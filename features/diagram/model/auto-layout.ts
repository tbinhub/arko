import { getRecommendedComponentNodeDimensions } from "@/features/diagram/nodes/component/component-node-sizing";
import {
    collectDescendantIds,
    fitGroupsToChildren,
    getAbsolutePosition,
} from "@/features/diagram/nodes/group/group-selection";
import { columnHandleId, parseColumnHandle } from "@/features/diagram/nodes/erd/table-model";
import { getConnectionTextSpace } from "@/features/diagram/edges/connection/connection-label-placement";
import type { DiagramEdge, DiagramNode } from "./types";

export type AutoLayoutDirection = "horizontal" | "vertical";
export type AutoLayoutSpacing = "compact" | "normal" | "spacious";

export const AUTO_LAYOUT_GRID = 16;

/** Gap between layers (along the flow), between siblings in a layer, and between clusters. */
const spacingPresets: Record<
    AutoLayoutSpacing,
    { layer: number; sibling: number; cluster: number }
> = {
    compact: { layer: 96, sibling: 40, cluster: 80 },
    normal: { layer: 112, sibling: 48, cluster: 96 },
    spacious: { layer: 160, sibling: 80, cluster: 144 },
};

type Box = { id: string; width: number; height: number };

function snap(value: number) {
    return Math.round(value / AUTO_LAYOUT_GRID) * AUTO_LAYOUT_GRID;
}

function sizeOf(node: DiagramNode) {
    const fallback =
        node.type === "component"
            ? getRecommendedComponentNodeDimensions(node.data)
            : { width: 160, height: 96 };
    return {
        width: node.width ?? node.measured?.width ?? fallback.width,
        height: node.height ?? node.measured?.height ?? fallback.height,
    };
}

/**
 * Pool-adjacent-violators: places boxes along one axis as close as possible to their `desired`
 * centres while keeping them in order and at least `gap` apart.
 */
function placeInOrder(sizes: number[], desired: number[], gap: number): number[] {
    const offsets: number[] = [];
    let run = 0;
    for (const size of sizes) {
        offsets.push(run);
        run += size + gap;
    }
    // Shifted tops q[i] = top[i] - offsets[i] must be non-decreasing.
    const blocks: { sum: number; count: number }[] = [];
    desired.forEach((centre, index) => {
        blocks.push({ sum: centre - sizes[index] / 2 - offsets[index], count: 1 });
        while (blocks.length > 1) {
            const last = blocks[blocks.length - 1];
            const before = blocks[blocks.length - 2];
            if (before.sum / before.count <= last.sum / last.count) break;
            blocks.splice(blocks.length - 2, 2, {
                sum: before.sum + last.sum,
                count: before.count + last.count,
            });
        }
    });
    const tops: number[] = [];
    for (const block of blocks) {
        for (let i = 0; i < block.count; i += 1) {
            tops.push(block.sum / block.count + offsets[tops.length]);
        }
    }
    return tops;
}

/**
 * Layered layout of one set of siblings. Returns top-left positions starting at (0, 0).
 * `links` are directed pairs between the given boxes. Edges that skip layers (or run backwards)
 * reserve a lane with invisible boxes so real nodes never sit on top of their line, and every
 * node is pulled towards the middle of its neighbours so fans and merges come out balanced.
 * A link's third value is the line length its label and multiplicities need between its nodes.
 */
function layoutLevel(
    boxes: Box[],
    links: [string, string, number?][],
    direction: AutoLayoutDirection,
    spacing: AutoLayoutSpacing,
): Map<string, { x: number; y: number }> {
    const {
        layer: LAYER_GAP,
        sibling: SIBLING_GAP,
        cluster: COMPONENT_GAP,
    } = spacingPresets[spacing];
    const LANE = 24;
    const horizontal = direction === "horizontal";
    const ids = boxes.map((box) => box.id);
    const boxById = new Map(boxes.map((box) => [box.id, box]));
    const out = new Map<string, string[]>(ids.map((id) => [id, []]));
    const seen = new Set<string>();
    const needOf = new Map<string, number>();
    for (const [from, to, need = 0] of links) {
        const key = `${from}>${to}`;
        needOf.set(key, Math.max(needOf.get(key) ?? 0, need));
        if (from === to || seen.has(key) || !out.has(from) || !out.has(to)) continue;
        seen.add(key);
        out.get(from)!.push(to);
    }

    // Break cycles: edges pointing back to a node on the current DFS path become "back" edges.
    const state = new Map<string, 0 | 1 | 2>();
    const forward: [string, string][] = [];
    const back: [string, string][] = [];
    const visit = (id: string) => {
        state.set(id, 1);
        for (const next of out.get(id)!) {
            if (state.get(next) === 1) {
                back.push([id, next]);
                continue;
            }
            forward.push([id, next]);
            if (!state.has(next)) visit(next);
        }
        state.set(id, 2);
    };
    for (const id of ids) if (!state.has(id)) visit(id);

    // Longest-path layering over the forward edges.
    const preds = new Map<string, string[]>(ids.map((id) => [id, []]));
    for (const [from, to] of forward) preds.get(to)!.push(from);
    const layerOf = new Map<string, number>();
    const assign = (id: string): number => {
        const known = layerOf.get(id);
        if (known !== undefined) return known;
        const layer = Math.max(-1, ...preds.get(id)!.map(assign)) + 1;
        layerOf.set(id, layer);
        return layer;
    };
    for (const id of ids) assign(id);

    // Spacing graph: every edge points from a lower to a higher layer; long ones get lane boxes.
    const dummySize = new Map<string, number>();
    const layerFor = new Map(layerOf);
    const below = new Map<string, string[]>(); // adjacent-layer links, upper -> lower
    const addLink = (upper: string, lower: string) => {
        below.set(upper, [...(below.get(upper) ?? []), lower]);
    };
    let dummyCount = 0;
    // Space an edge's text needs in the gap after layer `index`; long edges use their middle gap.
    const gapAfter = new Map<number, number>();
    const reserveGap = (upper: string, lower: string, need: number) => {
        const start = layerOf.get(upper)!;
        const span = layerOf.get(lower)! - start;
        if (!need || span < 1) return;
        const index = start + Math.floor((span - 1) / 2);
        gapAfter.set(index, Math.max(gapAfter.get(index) ?? 0, need));
    };
    const connect = (upper: string, lower: string) => {
        let previous = upper;
        for (let layer = layerOf.get(upper)! + 1; layer < layerOf.get(lower)!; layer += 1) {
            const id = `~lane${dummyCount++}`;
            dummySize.set(id, LANE);
            layerFor.set(id, layer);
            addLink(previous, id);
            previous = id;
        }
        addLink(previous, lower);
    };
    for (const [from, to] of forward) {
        connect(from, to);
        reserveGap(from, to, needOf.get(`${from}>${to}`) ?? 0);
    }
    for (const [from, to] of back) {
        // A back edge runs from a deeper layer to a shallower one; reserve space like a forward edge.
        const [upper, lower] = layerOf.get(from)! <= layerOf.get(to)! ? [from, to] : [to, from];
        if (layerOf.get(upper)! < layerOf.get(lower)!) connect(upper, lower);
        reserveGap(upper, lower, needOf.get(`${from}>${to}`) ?? 0);
    }

    const allIds = [...ids, ...dummySize.keys()];
    const down = new Map<string, string[]>(allIds.map((id) => [id, []]));
    const up = new Map<string, string[]>(allIds.map((id) => [id, []]));
    for (const [upper, lowers] of below) {
        for (const lower of lowers) {
            down.get(upper)!.push(lower);
            up.get(lower)!.push(upper);
        }
    }

    // Connected components (including lanes), each laid out alone and stacked along the cross axis.
    const componentOf = new Map<string, number>();
    const components: string[][] = [];
    for (const id of allIds) {
        if (componentOf.has(id)) continue;
        const members: string[] = [];
        const stack = [id];
        componentOf.set(id, components.length);
        while (stack.length) {
            const current = stack.pop()!;
            members.push(current);
            for (const next of [...down.get(current)!, ...up.get(current)!]) {
                if (componentOf.has(next)) continue;
                componentOf.set(next, components.length);
                stack.push(next);
            }
        }
        components.push(members);
    }

    const crossOf = (id: string) => {
        const box = boxById.get(id);
        return box ? (horizontal ? box.height : box.width) : dummySize.get(id)!;
    };
    const mainOf = (id: string) => {
        const box = boxById.get(id);
        return box ? (horizontal ? box.width : box.height) : 0;
    };

    const positions = new Map<string, { x: number; y: number }>();
    let crossCursor = 0;

    for (const members of components) {
        const memberSet = new Set(members);
        const layerCount = Math.max(...members.map((id) => layerFor.get(id)!)) + 1;
        const layers: string[][] = Array.from({ length: layerCount }, () => []);
        for (const id of allIds) if (memberSet.has(id)) layers[layerFor.get(id)!].push(id);

        // Reduce crossings: order each layer by the average slot of its neighbours, then swap
        // neighbours while that removes crossings, and keep the best ordering seen.
        const slot = new Map<string, number>();
        const reindex = () => layers.forEach((layer) => layer.forEach((id, i) => slot.set(id, i)));
        reindex();
        const pairCrossings = (index: number) => {
            // Crossings between layer `index` and the one below it.
            const lines: [number, number][] = [];
            for (const id of layers[index]) {
                for (const next of down.get(id)!) lines.push([slot.get(id)!, slot.get(next)!]);
            }
            let count = 0;
            for (let i = 0; i < lines.length; i += 1) {
                for (let j = i + 1; j < lines.length; j += 1) {
                    if ((lines[i][0] - lines[j][0]) * (lines[i][1] - lines[j][1]) < 0) count += 1;
                }
            }
            return count;
        };
        const totalCrossings = () => {
            let total = 0;
            for (let i = 0; i < layerCount - 1; i += 1) total += pairCrossings(i);
            return total;
        };
        const sweep = (index: number, neighbours: Map<string, string[]>) => {
            const score = (id: string) => {
                const around = neighbours.get(id)!;
                return around.length
                    ? around.reduce((sum, other) => sum + slot.get(other)!, 0) / around.length
                    : slot.get(id)!;
            };
            layers[index] = [...layers[index]].sort(
                (a, b) => score(a) - score(b) || slot.get(a)! - slot.get(b)!,
            );
            reindex();
        };
        const transpose = () => {
            let improved = true;
            for (let pass = 0; improved && pass < 8; pass += 1) {
                improved = false;
                for (let index = 0; index < layerCount; index += 1) {
                    for (let i = 0; i < layers[index].length - 1; i += 1) {
                        const around = [index - 1, index, index + 1].filter(
                            (layer) => layer >= 0 && layer < layerCount - 1,
                        );
                        const measure = () => around.reduce((sum, l) => sum + pairCrossings(l), 0);
                        const before = measure();
                        [layers[index][i], layers[index][i + 1]] = [
                            layers[index][i + 1],
                            layers[index][i],
                        ];
                        reindex();
                        if (measure() < before) improved = true;
                        else {
                            [layers[index][i], layers[index][i + 1]] = [
                                layers[index][i + 1],
                                layers[index][i],
                            ];
                            reindex();
                        }
                    }
                }
            }
        };
        let bestOrder = layers.map((layer) => [...layer]);
        let bestCrossings = totalCrossings();
        for (let round = 0; round < 8 && bestCrossings > 0; round += 1) {
            for (let i = 1; i < layerCount; i += 1) sweep(i, up);
            for (let i = layerCount - 2; i >= 0; i -= 1) sweep(i, down);
            transpose();
            const crossings = totalCrossings();
            if (crossings < bestCrossings) {
                bestCrossings = crossings;
                bestOrder = layers.map((layer) => [...layer]);
            }
        }
        bestOrder.forEach((layer, index) => (layers[index] = layer));
        reindex();

        // Start from tidy centred stacks, then pull every node towards its neighbours' middle.
        const centre = new Map<string, number>();
        layers.forEach((layer) => {
            const total =
                layer.reduce((sum, id) => sum + crossOf(id), 0) +
                SIBLING_GAP * Math.max(0, layer.length - 1);
            let cursor = -total / 2;
            for (const id of layer) {
                centre.set(id, cursor + crossOf(id) / 2);
                cursor += crossOf(id) + SIBLING_GAP;
            }
        });
        const relax = (index: number, neighbours: Map<string, string[]>) => {
            const layer = layers[index];
            const desired = layer.map((id) => {
                const around = neighbours.get(id)!;
                return around.length
                    ? around.reduce((sum, other) => sum + centre.get(other)!, 0) / around.length
                    : centre.get(id)!;
            });
            const tops = placeInOrder(layer.map(crossOf), desired, SIBLING_GAP);
            layer.forEach((id, i) => centre.set(id, tops[i] + crossOf(id) / 2));
        };
        for (let round = 0; round < 6; round += 1) {
            for (let i = 1; i < layerCount; i += 1) relax(i, up);
            for (let i = layerCount - 2; i >= 0; i -= 1) relax(i, down);
        }
        for (let i = 1; i < layerCount; i += 1) relax(i, up);

        const minCross = Math.min(...members.map((id) => centre.get(id)! - crossOf(id) / 2));
        const maxCross = Math.max(...members.map((id) => centre.get(id)! + crossOf(id) / 2));
        let mainCursor = 0;
        layers.forEach((layer, index) => {
            const layerMain = Math.max(0, ...layer.map(mainOf));
            for (const id of layer) {
                const box = boxById.get(id);
                if (!box) continue; // lane boxes only reserve space
                // Centre each box inside its layer column so mixed sizes still line up.
                const main = mainCursor + (layerMain - mainOf(id)) / 2;
                const cross = crossCursor + centre.get(id)! - crossOf(id) / 2 - minCross;
                positions.set(id, horizontal ? { x: main, y: cross } : { x: cross, y: main });
            }
            // Text gets its length plus half the preset gap, so the presets still differ.
            const textNeed = gapAfter.get(index);
            const gap = Math.max(LAYER_GAP, textNeed ? textNeed + LAYER_GAP / 2 : 0);
            mainCursor += layerMain + (layerMain > 0 ? gap : LAYER_GAP / 2);
        });
        crossCursor += maxCross - minCross + COMPONENT_GAP;
    }

    return positions;
}

function isLocked(node: DiagramNode) {
    return Boolean(node.data.locked);
}

/**
 * The nodes an auto layout should arrange for the current selection, or `null` when the whole
 * diagram should be arranged: with fewer than two selected items (or one group with fewer than
 * two children) there is nothing to arrange on its own.
 */
export function getAutoLayoutScope(
    nodes: readonly DiagramNode[],
    selectedIds: readonly string[],
): Set<string> | null {
    const selected = new Set(selectedIds);
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const hasSelectedAncestor = (node: DiagramNode) => {
        for (let id = node.parentId; id; id = byId.get(id)?.parentId) {
            if (selected.has(id)) return true;
        }
        return false;
    };
    const roots = nodes.filter((node) => selected.has(node.id) && !hasSelectedAncestor(node));
    const arrangeable =
        roots.length >= 2 ||
        roots.some(
            (node) =>
                node.type === "group" &&
                nodes.filter((child) => child.parentId === node.id).length >= 2,
        );
    if (!arrangeable) return null;
    return collectDescendantIds(
        nodes,
        roots.map((node) => node.id),
    );
}

/**
 * Arranges the diagram (or only the nodes in `scope`): connected nodes flow along `direction`, unconnected clusters are
 * stacked, groups are laid out from the inside out, everything lands on the 16px grid and edge
 * bends are reset. Locked nodes stay where they are.
 */
export function autoLayoutDiagram(
    nodes: readonly DiagramNode[],
    edges: readonly DiagramEdge[],
    direction: AutoLayoutDirection,
    spacing: AutoLayoutSpacing = "normal",
    scope: ReadonlySet<string> | null = null,
): { nodes: DiagramNode[]; edges: DiagramEdge[] } {
    let current = nodes.map((node) => ({
        ...node,
        position: { ...node.position },
    })) as DiagramNode[];
    const byId = () => new Map(current.map((node) => [node.id, node]));
    const depthOf = (node: DiagramNode, lookup: Map<string, DiagramNode>) => {
        let depth = 0;
        let parentId = node.parentId;
        while (parentId) {
            depth += 1;
            parentId = lookup.get(parentId)?.parentId;
        }
        return depth;
    };

    const lookup0 = byId();
    const parentIds = [
        ...new Set(current.filter((node) => node.parentId).map((node) => node.parentId!)),
    ].sort((a, b) => depthOf(lookup0.get(b)!, lookup0) - depthOf(lookup0.get(a)!, lookup0));
    const levels: (string | undefined)[] = [...parentIds, undefined];

    for (const parentId of levels) {
        const lookup = byId();
        const siblings = current.filter((node) => node.parentId === parentId);
        const movable = siblings.filter(
            (node) => !isLocked(node) && (!scope || scope.has(node.id)),
        );
        if (movable.length === 0) continue;

        // Map an edge endpoint to the sibling that contains it.
        const siblingOf = (id: string) => {
            let node = lookup.get(id);
            while (node && node.parentId !== parentId) {
                node = node.parentId ? lookup.get(node.parentId) : undefined;
            }
            return node?.id;
        };
        const movableIds = new Set(movable.map((node) => node.id));
        const links: [string, string, number][] = [];
        for (const edge of edges) {
            const from = siblingOf(edge.source);
            const to = siblingOf(edge.target);
            if (from && to && movableIds.has(from) && movableIds.has(to)) {
                links.push([from, to, getConnectionTextSpace(edge.data)]);
            }
        }

        const boxes = movable.map((node) => ({ id: node.id, ...sizeOf(node) }));
        const positions = layoutLevel(boxes, links, direction, spacing);
        // Keep the result where the diagram already was instead of jumping to the origin.
        const anchor = {
            x: Math.min(...movable.map((node) => node.position.x)),
            y: Math.min(...movable.map((node) => node.position.y)),
        };
        const origin = parentId || scope ? anchor : { x: snap(anchor.x), y: snap(anchor.y) };

        current = current.map((node) => {
            const position = positions.get(node.id);
            if (!position) return node;
            return {
                ...node,
                position: { x: origin.x + position.x, y: origin.y + position.y },
            };
        });
        // Size each group around its freshly arranged children before the next level up.
        current = fitGroupsToChildren(current);
    }

    const laidOut = fitGroupsToChildren(current);
    return { nodes: laidOut, edges: routeEdges(laidOut, edges, direction, scope) };
}

type Side = "top" | "right" | "bottom" | "left";
type Rect = { left: number; top: number; right: number; bottom: number };

function pickSides(source: Rect, target: Rect, direction: AutoLayoutDirection): [Side, Side] {
    const sepX = Math.max(target.left - source.right, source.left - target.right);
    const sepY = Math.max(target.top - source.bottom, source.top - target.bottom);
    let axis: "x" | "y";
    if (sepX > 0 && sepY > 0) axis = direction === "horizontal" ? "x" : "y";
    else if (sepX > 0) axis = "x";
    else if (sepY > 0) axis = "y";
    else axis = sepX >= sepY ? "x" : "y";

    if (axis === "x") {
        return target.left + target.right >= source.left + source.right
            ? ["right", "left"]
            : ["left", "right"];
    }
    return target.top + target.bottom >= source.top + source.bottom
        ? ["bottom", "top"]
        : ["top", "bottom"];
}

/**
 * Re-attaches every edge to the sides that face each other. Edges that share a side all meet at
 * that side's centre point, so a fan-out leaves (and a merge arrives) through a single point.
 */
/**
 * A connection drawn to a table column stays on that column; only its side may change, and a
 * column has no top or bottom, so it faces the other end horizontally. A table itself only has
 * connection points on the sides of its header, so the same holds for the table as a whole.
 */
function keepColumn(
    handle: string | null | undefined,
    picked: string | null | undefined,
    own: Rect,
    other: Rect,
    table: boolean,
) {
    const column = parseColumnHandle(handle);
    if (!column && !table) return picked;
    const side =
        picked === "left" || picked === "right"
            ? picked
            : (other.left + other.right) / 2 < (own.left + own.right) / 2
              ? "left"
              : "right";
    return column ? columnHandleId(column.columnId, side) : side;
}

function routeEdges(
    nodes: readonly DiagramNode[],
    edges: readonly DiagramEdge[],
    direction: AutoLayoutDirection,
    touched: ReadonlySet<string> | null,
): DiagramEdge[] {
    const lookup = new Map(nodes.map((node) => [node.id, node]));
    const rects = new Map<string, Rect>();
    for (const node of nodes) {
        const { x, y } = getAbsolutePosition(node, lookup);
        const { width, height } = sizeOf(node);
        rects.set(node.id, { left: x, top: y, right: x + width, bottom: y + height });
    }

    return edges.map((edge) => {
        // With a scoped layout, edges that do not touch the arranged nodes stay as they are.
        if (touched && !touched.has(edge.source) && !touched.has(edge.target)) return edge;
        const from = rects.get(edge.source);
        const to = rects.get(edge.target);
        const [sourceSide, targetSide] =
            from && to && edge.source !== edge.target
                ? pickSides(from, to, direction)
                : [edge.sourceHandle, edge.targetHandle];
        const isTable = (id: string) => {
            const node = lookup.get(id);
            return node?.type === "component" && Boolean(node.data.dbTable);
        };
        const sourceHandle =
            from && to
                ? keepColumn(edge.sourceHandle, sourceSide, from, to, isTable(edge.source))
                : sourceSide;
        const targetHandle =
            from && to
                ? keepColumn(edge.targetHandle, targetSide, to, from, isTable(edge.target))
                : targetSide;

        return {
            ...edge,
            sourceHandle,
            targetHandle,
            data: edge.data
                ? { ...edge.data, line: { ...edge.data.line, bendPoints: [] } }
                : edge.data,
        };
    }) as DiagramEdge[];
}

/**
 * Counts how many pairs of edges cross when each edge is drawn as a straight line between node
 * centres. Edges that share a node never count. Used to report how much a layout helped.
 */
export function countEdgeCrossings(
    nodes: readonly DiagramNode[],
    edges: readonly DiagramEdge[],
): number {
    const lookup = new Map(nodes.map((node) => [node.id, node]));
    const centre = (id: string) => {
        const node = lookup.get(id);
        if (!node) return null;
        const { x, y } = getAbsolutePosition(node, lookup);
        const { width, height } = sizeOf(node);
        return { x: x + width / 2, y: y + height / 2 };
    };
    const lines = edges.flatMap((edge) => {
        const from = centre(edge.source);
        const to = centre(edge.target);
        return from && to && edge.source !== edge.target ? [{ edge, from, to }] : [];
    });
    const side = (
        a: { x: number; y: number },
        b: { x: number; y: number },
        c: { x: number; y: number },
    ) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
    let count = 0;
    for (let i = 0; i < lines.length; i += 1) {
        for (let j = i + 1; j < lines.length; j += 1) {
            const a = lines[i];
            const b = lines[j];
            if (
                a.edge.source === b.edge.source ||
                a.edge.source === b.edge.target ||
                a.edge.target === b.edge.source ||
                a.edge.target === b.edge.target
            )
                continue;
            if (
                side(a.from, a.to, b.from) * side(a.from, a.to, b.to) < 0 &&
                side(b.from, b.to, a.from) * side(b.from, b.to, a.to) < 0
            )
                count += 1;
        }
    }

    return count;
}

/**
 * One-click layout: tries both directions and keeps the one whose overall shape is closest to
 * a wide landscape screen, so a long chain runs left to right and a wide fan-out runs top to bottom.
 */
export function autoLayoutBest(
    nodes: readonly DiagramNode[],
    edges: readonly DiagramEdge[],
    scope: ReadonlySet<string> | null = null,
    options: { direction?: AutoLayoutDirection | "auto"; spacing?: AutoLayoutSpacing } = {},
) {
    const { direction: chosen = "auto", spacing = "normal" } = options;
    if (chosen !== "auto") return autoLayoutDiagram(nodes, edges, chosen, spacing, scope);
    const candidates = (["horizontal", "vertical"] as const).map((direction) =>
        autoLayoutDiagram(nodes, edges, direction, spacing, scope),
    );
    const score = (result: { nodes: DiagramNode[] }) => {
        const lookup = new Map(result.nodes.map((node) => [node.id, node]));
        let right = -Infinity;
        let bottom = -Infinity;
        let left = Infinity;
        let top = Infinity;
        for (const node of result.nodes) {
            if (scope && !scope.has(node.id)) continue;
            const { x, y } = getAbsolutePosition(node, lookup);
            const { width, height } = sizeOf(node);
            left = Math.min(left, x);
            top = Math.min(top, y);
            right = Math.max(right, x + width);
            bottom = Math.max(bottom, y + height);
        }
        return Math.abs(Math.log((right - left) / (bottom - top) / 2));
    };
    // Reading order favours left to right, so it gets a small head start.
    return score(candidates[0]) - 0.2 <= score(candidates[1]) ? candidates[0] : candidates[1];
}
