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

// Gap between layers along the flow between siblings in a layer and between clusters
const spacingPresets: Record<
    AutoLayoutSpacing,
    { layer: number; sibling: number; cluster: number }
> = {
    compact: { layer: 96, sibling: 40, cluster: 80 },
    normal: { layer: 112, sibling: 48, cluster: 96 },
    spacious: { layer: 160, sibling: 80, cluster: 144 },
};

type Box = { id: string; width: number; height: number };

// A line between two boxes of one level
// The offsets say how far the real end node sits from the middle of its box on the cross axis
type LevelLink = {
    from: string;
    to: string;
    need: number;
    fromOffset: number;
    toOffset: number;
};

// A box with a line that leaves the level so the line must reach the edge of the level
// The pull says how far the other end of the line sits from this box on the cross axis
type LevelExit = { id: string; direction: "in" | "out"; pull: number; offset: number };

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

// Pool adjacent violators places boxes along one axis as close as possible to their desired
// centres while keeping them in order and at least gap apart
function placeInOrder(
    sizes: number[],
    desired: number[],
    gap: number,
    weights: number[] = sizes.map(() => 1),
): number[] {
    const offsets: number[] = [];
    let run = 0;
    for (const size of sizes) {
        offsets.push(run);
        run += size + gap;
    }
    // Shifted tops q i top i offsets i must be non decreasing
    const blocks: { sum: number; weight: number; count: number }[] = [];
    desired.forEach((centre, index) => {
        blocks.push({
            sum: (centre - sizes[index] / 2 - offsets[index]) * weights[index],
            weight: weights[index],
            count: 1,
        });
        while (blocks.length > 1) {
            const last = blocks[blocks.length - 1];
            const before = blocks[blocks.length - 2];
            if (before.sum / before.weight <= last.sum / last.weight) break;
            blocks.splice(blocks.length - 2, 2, {
                sum: before.sum + last.sum,
                weight: before.weight + last.weight,
                count: before.count + last.count,
            });
        }
    });
    const tops: number[] = [];
    for (const block of blocks) {
        for (let i = 0; i < block.count; i += 1) {
            tops.push(block.sum / block.weight + offsets[tops.length]);
        }
    }
    return tops;
}

// Layered layout of one set of siblings Returns top left positions starting at 0 0
// links are directed pairs between the given boxes Edges that skip layers or run backwards
// reserve a lane with invisible boxes so real nodes never sit on top of their line and every
// node is pulled towards the middle of its neighbours so fans and merges come out balanced
// A link s third value is the line length its label and multiplicities need between its nodes
function layoutLevel(
    boxes: Box[],
    links: LevelLink[],
    exits: LevelExit[],
    direction: AutoLayoutDirection,
    spacing: AutoLayoutSpacing,
): Map<string, { x: number; y: number }> {
    const {
        layer: LAYER_GAP,
        sibling: SIBLING_GAP,
        cluster: COMPONENT_GAP,
    } = spacingPresets[spacing];
    const LANE = 24;
    const LANE_WEIGHT = 6;
    const PULL_PER_SLOT = 120;
    const horizontal = direction === "horizontal";
    const ids = boxes.map((box) => box.id);
    const boxById = new Map(boxes.map((box) => [box.id, box]));
    const out = new Map<string, string[]>(ids.map((id) => [id, []]));
    const seen = new Set<string>();
    const needOf = new Map<string, number>();
    // For each pair the shifts that line up the real end nodes instead of the box middles
    const shifts = new Map<string, number[]>();
    for (const { from, to, need, fromOffset, toOffset } of links) {
        const key = `${from}>${to}`;
        needOf.set(key, Math.max(needOf.get(key) ?? 0, need));
        if (from === to || !out.has(from) || !out.has(to)) continue;
        shifts.set(`${from}|${to}`, [
            ...(shifts.get(`${from}|${to}`) ?? []),
            toOffset - fromOffset,
        ]);
        shifts.set(`${to}|${from}`, [
            ...(shifts.get(`${to}|${from}`) ?? []),
            fromOffset - toOffset,
        ]);
        if (seen.has(key)) continue;
        seen.add(key);
        out.get(from)!.push(to);
    }
    const addShift = (id: string, other: string, value: number) => {
        shifts.set(`${id}|${other}`, [...(shifts.get(`${id}|${other}`) ?? []), value]);
    };
    // The real end nodes of each link so the lanes of a long line can start and end at them
    const endOffsets = new Map<string, [number, number][]>();
    for (const { from, to, fromOffset, toOffset } of links) {
        const key = `${from}>${to}`;
        endOffsets.set(key, [...(endOffsets.get(key) ?? []), [fromOffset, toOffset]]);
    }
    const average = (values: number[]) =>
        values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
    const offsetsOf = (from: string, to: string): [number, number] => {
        const list = endOffsets.get(`${from}>${to}`) ?? endOffsets.get(`${to}>${from}`) ?? [];
        const flipped = !endOffsets.has(`${from}>${to}`);
        const first = average(list.map(([a, b]) => (flipped ? b : a)));
        const second = average(list.map(([a, b]) => (flipped ? a : b)));
        return [first, second];
    };
    // Makes the lane next to a node start at the real end node and not at the box middle
    const anchorLane = (lane: string, node: string, offset: number) => {
        addShift(lane, node, offset);
        addShift(node, lane, -offset);
    };
    const shiftOf = (id: string, other: string) => {
        const list = shifts.get(`${id}|${other}`);
        return list ? list.reduce((sum, value) => sum + value, 0) / list.length : 0;
    };

    // A box with one neighbour that hangs off a box in the middle of the flow sits beside that box
    // in the same layer so the main flow stays on one straight line like a spine with satellites
    const neighboursOf = new Map<string, Set<string>>(ids.map((id) => [id, new Set<string>()]));
    for (const [from, targets] of out) {
        for (const to of targets) {
            if (from === to) continue;
            neighboursOf.get(from)!.add(to);
            neighboursOf.get(to)!.add(from);
        }
    }
    const exitIds = new Set(exits.map((exit) => exit.id));
    const leafParent = new Map<string, { parent: string; side: 1 | -1; rank: number }>();
    const leafCandidates = ids.filter(
        (id) => neighboursOf.get(id)!.size === 1 && !exitIds.has(id) && boxById.has(id),
    );
    const isCandidate = new Set(leafCandidates);
    const leavesOf = new Map<string, string[]>();
    for (const id of leafCandidates) {
        const parent = [...neighboursOf.get(id)!][0];
        if (isCandidate.has(parent)) continue;
        const others = [...neighboursOf.get(parent)!].filter((other) => !isCandidate.has(other));
        const hasBefore =
            others.some((other) => out.get(other)!.includes(parent)) ||
            exits.some((exit) => exit.id === parent && exit.direction === "in");
        const hasAfter =
            others.some((other) => out.get(parent)!.includes(other)) ||
            exits.some((exit) => exit.id === parent && exit.direction === "out");
        if (!hasBefore || !hasAfter) continue;
        leavesOf.set(parent, [...(leavesOf.get(parent) ?? []), id]);
    }
    for (const [parent, leaves] of leavesOf) {
        leaves.forEach((id, index) => {
            leafParent.set(id, {
                parent,
                side: index % 2 === 0 ? -1 : 1,
                rank: Math.floor(index / 2),
            });
            out.get(id)!.length = 0;
            const incoming = out.get(parent)!;
            const at = incoming.indexOf(id);
            if (at >= 0) incoming.splice(at, 1);
        });
    }
    for (const [id, targets] of out) {
        for (let i = targets.length - 1; i >= 0; i -= 1) {
            if (leafParent.has(targets[i])) targets.splice(i, 1);
        }
        void id;
    }

    // Break cycles edges pointing back to a node on the current DFS path become back edges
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

    // Longest path layering over the forward edges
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

    // A satellite shares the layer of the box it hangs off
    for (const [id, { parent }] of leafParent) layerOf.set(id, layerOf.get(parent)!);
    // A box that starts a flow moves next to the first box it feeds so its lines stay short
    for (const id of ids) {
        const followers = forward.filter(([from]) => from === id).map(([, to]) => to);
        if (preds.get(id)!.length === 0 && followers.length) {
            const latest = Math.min(...followers.map((next) => layerOf.get(next)!)) - 1;
            if (latest > layerOf.get(id)!) layerOf.set(id, latest);
        }
    }
    // A box that has lines only to the outside sits in the middle layer of the flow
    // when lines arrive it sits early and when lines leave it sits late
    const flowDepth = Math.max(0, ...layerOf.values());
    const loose = new Set<string>();
    if (flowDepth > 0) {
        for (const id of ids) {
            if (preds.get(id)!.length || out.get(id)!.length) continue;
            const ways = new Set(exits.filter((exit) => exit.id === id).map((e) => e.direction));
            if (!ways.size) continue;
            loose.add(id);
            layerOf.set(
                id,
                ways.size === 2 ? Math.floor(flowDepth / 2) : ways.has("in") ? 0 : flowDepth,
            );
        }
    }

    // Spacing graph every edge points from a lower to a higher layer long ones get lane boxes
    const dummySize = new Map<string, number>();
    const layerFor = new Map(layerOf);
    // adjacent layer links upper lower
    const below = new Map<string, string[]>();
    const addLink = (upper: string, lower: string) => {
        below.set(upper, [...(below.get(upper) ?? []), lower]);
    };
    let dummyCount = 0;
    // Space an edge s text needs in the gap after layer index long edges use their middle gap
    const gapAfter = new Map<number, number>();
    const reserveGap = (upper: string, lower: string, need: number) => {
        const start = layerOf.get(upper)!;
        const span = layerOf.get(lower)! - start;
        if (!need || span < 1) return;
        const index = start + Math.floor((span - 1) / 2);
        gapAfter.set(index, Math.max(gapAfter.get(index) ?? 0, need));
    };
    const connect = (upper: string, lower: string) => {
        const made: string[] = [];
        let previous = upper;
        for (let layer = layerOf.get(upper)! + 1; layer < layerOf.get(lower)!; layer += 1) {
            const id = `~lane${dummyCount++}`;
            dummySize.set(id, LANE);
            layerFor.set(id, layer);
            addLink(previous, id);
            previous = id;
            made.push(id);
        }
        addLink(previous, lower);
        return made;
    };
    for (const [from, to] of forward) {
        const made = connect(from, to);
        if (made.length) {
            const [fromOffset, toOffset] = offsetsOf(from, to);
            anchorLane(made[0], from, fromOffset);
            anchorLane(made[made.length - 1], to, toOffset);
        }
        reserveGap(from, to, needOf.get(`${from}>${to}`) ?? 0);
    }
    for (const [from, to] of back) {
        // A back edge runs from a deeper layer to a shallower one reserve space like a forward edge
        const [upper, lower] = layerOf.get(from)! <= layerOf.get(to)! ? [from, to] : [to, from];
        if (layerOf.get(upper)! < layerOf.get(lower)!) {
            const made = connect(upper, lower);
            if (made.length) {
                const [upperOffset, lowerOffset] = offsetsOf(upper, lower);
                anchorLane(made[0], upper, upperOffset);
                anchorLane(made[made.length - 1], lower, lowerOffset);
            }
        }
        reserveGap(upper, lower, needOf.get(`${from}>${to}`) ?? 0);
    }

    // A line that leaves the level gets a lane through the layers between its node and the edge
    const deepest = Math.max(0, ...layerOf.values());
    // Lanes that lean towards the node at the far end of their line
    const lanePull = new Map<string, number>();
    const exitGroups = new Map<
        string,
        { id: string; way: "in" | "out"; pulls: number[]; offsets: number[] }
    >();
    for (const { id, direction: way, pull, offset } of exits) {
        const key = `${id}|${way}`;
        const group = exitGroups.get(key) ?? { id, way, pulls: [], offsets: [] };
        group.pulls.push(pull);
        group.offsets.push(offset);
        exitGroups.set(key, group);
    }
    for (const { id, way, pulls, offsets } of exitGroups.values()) {
        if (!layerOf.has(id)) continue;
        const layer = layerOf.get(id)!;
        const pull = pulls.reduce((sum, value) => sum + value, 0) / pulls.length;
        let chain: string[] = [];
        if (way === "in" && layer > 0) {
            const head = `~exit${dummyCount++}`;
            dummySize.set(head, LANE);
            layerFor.set(head, 0);
            layerOf.set(head, 0);
            chain = [head, ...connect(head, id)];
        }
        if (way === "out" && layer < deepest) {
            const tail = `~exit${dummyCount++}`;
            dummySize.set(tail, LANE);
            layerFor.set(tail, deepest);
            layerOf.set(tail, deepest);
            chain = [...connect(id, tail), tail];
        }
        if (chain.length) {
            anchorLane(way === "out" ? chain[0] : chain[chain.length - 1], id, average(offsets));
        }
        // The far end leans the most and the lanes nearer the node lean less
        chain.forEach((lane, index) => {
            const share =
                way === "out" ? (index + 1) / chain.length : (chain.length - index) / chain.length;
            lanePull.set(lane, pull * share);
        });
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

    // Connected components including lanes each laid out alone and stacked along the cross axis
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
    // A satellite joins the component of the box it hangs off
    for (const [id, { parent }] of leafParent) {
        const own = components.find((members) => members.includes(id));
        const target = components.find((members) => members.includes(parent));
        if (!own || !target || own === target) continue;
        target.push(...own);
        components.splice(components.indexOf(own), 1);
    }
    // A loose box joins the biggest component so it sits inside the flow and not below it
    const realCount = (members: string[]) => members.filter((id) => boxById.has(id)).length;
    const biggest = components.reduce(
        (best, members) => (realCount(members) > realCount(best) ? members : best),
        components[0],
    );
    if (loose.size && realCount(biggest) > 1) {
        for (let i = components.length - 1; i >= 0; i -= 1) {
            const members = components[i];
            if (members === biggest) continue;
            const real = members.filter((id) => boxById.has(id));
            if (real.length === 1 && loose.has(real[0])) {
                biggest.push(...members);
                components.splice(i, 1);
            }
        }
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

        // Reduce crossings order each layer by the average slot of its neighbours then swap
        // neighbours while that removes crossings and keep the best ordering seen
        const slot = new Map<string, number>();
        const reindex = () => layers.forEach((layer) => layer.forEach((id, i) => slot.set(id, i)));
        reindex();
        const pairCrossings = (index: number) => {
            // Crossings between layer index and the one below it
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
                const base = around.length
                    ? around.reduce((sum, other) => sum + slot.get(other)!, 0) / around.length
                    : slot.get(id)!;
                // A lane that heads for a far away node goes to that side of its layer
                return base + (lanePull.get(id) ?? 0) / PULL_PER_SLOT;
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
        // Satellites sit right beside the box they hang off one side first then the other
        layers.forEach((layer, index) => {
            const satellites = layer.filter((id) => leafParent.has(id));
            if (!satellites.length) return;
            const rest = layer.filter((id) => !leafParent.has(id));
            const ordered: string[] = [];
            for (const id of rest) {
                const mine = satellites.filter((leaf) => leafParent.get(leaf)!.parent === id);
                const before = mine.filter((leaf) => leafParent.get(leaf)!.side < 0);
                const after = mine.filter((leaf) => leafParent.get(leaf)!.side > 0);
                ordered.push(...before.reverse(), id, ...after);
            }
            layers[index] = ordered;
        });
        reindex();

        // Start from tidy centred stacks then pull every node towards its neighbours middle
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
        // The longest chain of boxes is the spine of the flow and is kept on one straight line
        const spineLength = new Map<string, number>();
        const spineBefore = new Map<string, string>();
        const inComponent = forward
            .filter(([from, to]) => memberSet.has(from) && memberSet.has(to))
            .sort((a, b) => layerOf.get(a[0])! - layerOf.get(b[0])!);
        const ordered = ids
            .filter((id) => memberSet.has(id))
            .sort((a, b) => layerOf.get(a)! - layerOf.get(b)!);
        // A chain that starts at a line from outside or ends at a line to outside wins a tie
        const startsOutside = (id: string) =>
            exits.some((exit) => exit.id === id && exit.direction === "in");
        const endsOutside = (id: string) =>
            exits.some((exit) => exit.id === id && exit.direction === "out");
        for (const id of ordered) spineLength.set(id, startsOutside(id) ? 0.5 : 0);
        for (const id of ordered) {
            for (const [from, to] of inComponent) {
                if (to !== id || layerOf.get(to)! - layerOf.get(from)! !== 1) continue;
                const length = spineLength.get(from)! + 1;
                if (length > spineLength.get(id)!) {
                    spineLength.set(id, length);
                    spineBefore.set(id, from);
                }
            }
        }
        const spineNext = new Map<string, string>();
        const spineIds = new Set<string>();
        let spineEnd = ordered[0];
        const endScore = (id: string) => spineLength.get(id)! + (endsOutside(id) ? 0.5 : 0);
        for (const id of ordered) if (endScore(id) > endScore(spineEnd)) spineEnd = id;
        if (spineLength.get(spineEnd)! >= 2) {
            for (let id: string | undefined = spineEnd; id; id = spineBefore.get(id)) {
                spineIds.add(id);
                const before = spineBefore.get(id);
                if (before) spineNext.set(before, id);
            }
        }
        let straighten: Map<string, number> | null = null;
        // A line that skips over a spine box would run straight through it so the spine bends then
        const skipsSpine = inComponent.some(
            ([from, to]) =>
                spineIds.has(from) && spineIds.has(to) && layerOf.get(to)! - layerOf.get(from)! > 1,
        );
        if (skipsSpine) spineIds.clear();
        const relax = (index: number, neighbours: Map<string, string[]>) => {
            const layer = layers[index];
            const desired = layer.map((id) => {
                const satellite = leafParent.get(id);
                if (satellite) {
                    // The line to a satellite is as long as its label needs
                    const { parent } = satellite;
                    const need = Math.max(
                        needOf.get(`${parent}>${id}`) ?? 0,
                        needOf.get(`${id}>${parent}`) ?? 0,
                    );
                    const gap = Math.max(SIBLING_GAP, need);
                    const reach =
                        crossOf(parent) / 2 +
                        satellite.rank * (gap + crossOf(id)) +
                        gap +
                        crossOf(id) / 2;
                    return centre.get(parent)! + satellite.side * reach;
                }
                if (straighten !== null && spineIds.has(id)) return straighten.get(id)!;
                if (spineIds.has(id)) {
                    const next = spineNext.get(id);
                    const before = spineBefore.get(id);
                    const mates = [
                        next,
                        before && spineIds.has(before) ? before : undefined,
                    ].filter((mate): mate is string => Boolean(mate));
                    if (mates.length) {
                        return (
                            mates.reduce(
                                (sum, mate) => sum + centre.get(mate)! + shiftOf(id, mate),
                                0,
                            ) / mates.length
                        );
                    }
                }
                const around = neighbours.get(id)!;
                return around.length
                    ? around.reduce(
                          (sum, other) => sum + centre.get(other)! + shiftOf(id, other),
                          0,
                      ) /
                          around.length +
                          (lanePull.get(id) ?? 0)
                    : centre.get(id)!;
            });
            // Lanes weigh more so a long line keeps its straight path and nodes step aside
            const tops = placeInOrder(
                layer.map(crossOf),
                desired,
                SIBLING_GAP,
                layer.map((id) =>
                    !boxById.has(id)
                        ? LANE_WEIGHT
                        : spineIds.has(id)
                          ? straighten === null
                              ? 4
                              : 400
                          : 1,
                ),
            );
            layer.forEach((id, i) => centre.set(id, tops[i] + crossOf(id) / 2));
        };
        for (let round = 0; round < 6; round += 1) {
            for (let i = 1; i < layerCount; i += 1) relax(i, up);
            for (let i = layerCount - 2; i >= 0; i -= 1) relax(i, down);
        }
        for (let i = 1; i < layerCount; i += 1) relax(i, up);
        // Last the spine goes on one line and the other boxes settle around it
        if (spineIds.size > 1) {
            // Each spine box sits so the real ends of its lines meet at one height
            const first = [...spineIds].find((id) => !spineIds.has(spineBefore.get(id) ?? ""))!;
            const lead = new Map<string, number>([[first, 0]]);
            for (let id = first; spineNext.has(id); id = spineNext.get(id)!) {
                const next = spineNext.get(id)!;
                lead.set(next, lead.get(id)! - shiftOf(id, next));
            }
            const base =
                [...lead].reduce((sum, [id, value]) => sum + centre.get(id)! - value, 0) /
                lead.size;
            straighten = new Map([...lead].map(([id, value]) => [id, base + value]));
            for (let round = 0; round < 2; round += 1) {
                for (let i = 0; i < layerCount; i += 1) relax(i, up);
            }
        }

        const minCross = Math.min(...members.map((id) => centre.get(id)! - crossOf(id) / 2));
        const maxCross = Math.max(...members.map((id) => centre.get(id)! + crossOf(id) / 2));
        let mainCursor = 0;
        layers.forEach((layer, index) => {
            const layerMain = Math.max(0, ...layer.map(mainOf));
            for (const id of layer) {
                const box = boxById.get(id);
                // lane boxes only reserve space
                if (!box) continue;
                // Centre each box inside its layer column so mixed sizes still line up
                const main = mainCursor + (layerMain - mainOf(id)) / 2;
                const cross = crossCursor + centre.get(id)! - crossOf(id) / 2 - minCross;
                positions.set(id, horizontal ? { x: main, y: cross } : { x: cross, y: main });
            }
            // Text gets its length plus half the preset gap so the presets still differ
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

// The nodes an auto layout should arrange for the current selection or null when the whole
// diagram should be arranged with fewer than two selected items or one group with fewer than
// two children there is nothing to arrange on its own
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

// Arranges the diagram or only the nodes in scope connected nodes flow along direction unconnected clusters are
// stacked groups are laid out from the inside out everything lands on the 16px grid and edge
// bends are reset Locked nodes stay where they are
function arrangeOnce(
    nodes: readonly DiagramNode[],
    edges: readonly DiagramEdge[],
    direction: AutoLayoutDirection,
    spacing: AutoLayoutSpacing,
    scope: ReadonlySet<string> | null,
    earlier: readonly DiagramNode[] | null,
): DiagramNode[] {
    const earlierById = earlier ? new Map(earlier.map((node) => [node.id, node])) : null;
    // The middle of a node on the cross axis in an earlier arrangement
    const earlierCross = (id: string) => {
        const node = earlierById?.get(id);
        if (!node || !earlierById) return 0;
        const { x, y } = getAbsolutePosition(node, earlierById);
        const size = sizeOf(node);
        return direction === "horizontal" ? y + size.height / 2 : x + size.width / 2;
    };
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

        // Map an edge endpoint to the sibling that contains it
        const siblingOf = (id: string) => {
            let node = lookup.get(id);
            while (node && node.parentId !== parentId) {
                node = node.parentId ? lookup.get(node.parentId) : undefined;
            }
            return node?.id;
        };
        const movableIds = new Set(movable.map((node) => node.id));
        const horizontal = direction === "horizontal";
        // How far a node sits from the middle of the box that holds it on the cross axis
        const offsetWithin = (nodeId: string, boxId: string) => {
            if (nodeId === boxId) return 0;
            const inner = lookup.get(nodeId);
            const outer = lookup.get(boxId);
            if (!inner || !outer) return 0;
            const a = getAbsolutePosition(inner, lookup);
            const b = getAbsolutePosition(outer, lookup);
            const size = sizeOf(inner);
            const outerSize = sizeOf(outer);
            return horizontal
                ? a.y + size.height / 2 - (b.y + outerSize.height / 2)
                : a.x + size.width / 2 - (b.x + outerSize.width / 2);
        };
        const links: LevelLink[] = [];
        const exits: LevelExit[] = [];
        for (const edge of edges) {
            const from = siblingOf(edge.source);
            const to = siblingOf(edge.target);
            if (from && to && movableIds.has(from) && movableIds.has(to)) {
                links.push({
                    from,
                    to,
                    need: getConnectionTextSpace(edge.data),
                    fromOffset: offsetWithin(edge.source, from),
                    toOffset: offsetWithin(edge.target, to),
                });
            } else if (from && !to && movableIds.has(from)) {
                const pull = earlier ? earlierCross(edge.target) - earlierCross(edge.source) : 0;
                exits.push({
                    id: from,
                    direction: "out",
                    pull,
                    offset: offsetWithin(edge.source, from),
                });
            } else if (!from && to && movableIds.has(to)) {
                const pull = earlier ? earlierCross(edge.source) - earlierCross(edge.target) : 0;
                exits.push({
                    id: to,
                    direction: "in",
                    pull,
                    offset: offsetWithin(edge.target, to),
                });
            }
        }

        const boxes = movable.map((node) => ({ id: node.id, ...sizeOf(node) }));
        const positions = layoutLevel(boxes, links, exits, direction, spacing);
        // Keep the result where the diagram already was instead of jumping to the origin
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
        // Size each group around its freshly arranged children before the next level up
        current = fitGroupsToChildren(current);
    }

    return fitGroupsToChildren(current);
}

// Arranges the diagram or only the nodes in scope twice The second pass knows where the
// other end of each line that leaves a group ended up so its lane leans the right way
// The arrangement with fewer lines through nodes and fewer crossings is kept
export function autoLayoutDiagram(
    all: readonly DiagramNode[],
    edges: readonly DiagramEdge[],
    direction: AutoLayoutDirection,
    spacing: AutoLayoutSpacing = "normal",
    scope: ReadonlySet<string> | null = null,
): { nodes: DiagramNode[]; edges: DiagramEdge[] } {
    // An empty frame is a backdrop placed by hand so it takes no part and keeps its place
    const filled = new Set(all.map((node) => node.parentId));
    const backdrops = all.filter(
        (node) => node.type === "group" && node.data.frame && !filled.has(node.id),
    );
    const nodes = all.filter((node) => !backdrops.includes(node));
    const finish = (laidOut: DiagramNode[]) => {
        // Lines through nodes are fixed afterwards but only when the whole diagram is arranged
        const tidy = scope ? laidOut : repairLineHits(laidOut, edges, direction);
        return { nodes: tidy, edges: routeEdges(tidy, edges, direction, scope) };
    };
    const first = finish(arrangeOnce(nodes, edges, direction, spacing, scope, null));
    // Without groups nothing leaves a group so one pass is all there is
    const keep = (result: typeof first) => ({
        ...result,
        nodes: [...backdrops, ...result.nodes],
    });
    if (!nodes.some((node) => node.type === "group")) return keep(first);
    const second = finish(arrangeOnce(nodes, edges, direction, spacing, scope, first.nodes));
    const cost = (result: { nodes: DiagramNode[]; edges: DiagramEdge[] }) =>
        countEdgeNodeHits(result.nodes, result.edges) +
        countEdgeCrossings(result.nodes, result.edges) * 0.75;
    return keep(cost(second) < cost(first) ? second : first);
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

// Re attaches every edge to the sides that face each other Edges that share a side all meet at
// that side s centre point so a fan out leaves and a merge arrives through a single point
// A connection drawn to a table column stays on that column only its side may change and a
// column has no top or bottom so it faces the other end horizontally A table itself only has
// connection points on the sides of its header so the same holds for the table as a whole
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
        // With a scoped layout edges that do not touch the arranged nodes stay as they are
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

// Points every edge at the sides of its two nodes that face each other
export function attachEdgeSides(
    nodes: readonly DiagramNode[],
    edges: readonly DiagramEdge[],
    direction: AutoLayoutDirection,
): DiagramEdge[] {
    return routeEdges(nodes, edges, direction, null);
}

// Counts how many pairs of edges cross when each edge is drawn as a straight line between node
// centres Edges that share a node never count Used to report how much a layout helped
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

type Point = { x: number; y: number };

function controlOffset(distance: number) {
    return distance >= 0 ? 0.5 * distance : 0.25 * 25 * Math.sqrt(-distance);
}

function sideOfHandle(handle: string | null | undefined): Side | null {
    const column = parseColumnHandle(handle);
    const name = column ? column.side : handle;
    return name === "top" || name === "right" || name === "bottom" || name === "left" ? name : null;
}

function sidePoint(rect: Rect, side: Side): Point {
    const x = (rect.left + rect.right) / 2;
    const y = (rect.top + rect.bottom) / 2;
    if (side === "left") return { x: rect.left, y };
    if (side === "right") return { x: rect.right, y };
    if (side === "top") return { x, y: rect.top };
    return { x, y: rect.bottom };
}

function control(side: Side, from: Point, to: Point): Point {
    if (side === "left") return { x: from.x - controlOffset(from.x - to.x), y: from.y };
    if (side === "right") return { x: from.x + controlOffset(to.x - from.x), y: from.y };
    if (side === "top") return { x: from.x, y: from.y - controlOffset(from.y - to.y) };
    return { x: from.x, y: from.y + controlOffset(to.y - from.y) };
}

// Points along the line the editor would draw between two sides
function sampleLine(
    shape: "straight" | "smooth-step" | "bezier",
    start: Point,
    startSide: Side,
    end: Point,
    endSide: Side,
): Point[] {
    if (shape === "straight") return [start, end];
    if (shape === "smooth-step") {
        const horizontal = startSide === "left" || startSide === "right";
        return horizontal
            ? [
                  start,
                  { x: (start.x + end.x) / 2, y: start.y },
                  { x: (start.x + end.x) / 2, y: end.y },
                  end,
              ]
            : [
                  start,
                  { x: start.x, y: (start.y + end.y) / 2 },
                  { x: end.x, y: (start.y + end.y) / 2 },
                  end,
              ];
    }
    const c1 = control(startSide, start, end);
    const c2 = control(endSide, end, start);
    return Array.from({ length: 33 }, (_, i) => {
        const u = i / 32;
        const a = (1 - u) ** 3;
        const b = 3 * (1 - u) ** 2 * u;
        const c = 3 * (1 - u) * u ** 2;
        const d = u ** 3;
        return {
            x: a * start.x + b * c1.x + c * c2.x + d * end.x,
            y: a * start.y + b * c1.y + c * c2.y + d * end.y,
        };
    });
}

function segmentHitsRect(a: Point, b: Point, rect: Rect) {
    let enter = 0;
    let leave = 1;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const p = [-dx, dx, -dy, dy];
    const q = [a.x - rect.left, rect.right - a.x, a.y - rect.top, rect.bottom - a.y];
    for (let i = 0; i < 4; i += 1) {
        if (p[i] === 0) {
            if (q[i] < 0) return false;
            continue;
        }
        const ratio = q[i] / p[i];
        if (p[i] < 0) {
            if (ratio > leave) return false;
            enter = Math.max(enter, ratio);
        } else {
            if (ratio < enter) return false;
            leave = Math.min(leave, ratio);
        }
    }
    return true;
}

// Counts the nodes that a drawn line passes through without being one of its ends The line is
// traced the way the editor draws it from the connection side of each end node
const HIT_MARGIN = 8;

export function findEdgeNodeHits(
    nodes: readonly DiagramNode[],
    edges: readonly DiagramEdge[],
): { edge: string; node: string }[] {
    const lookup = new Map(nodes.map((node) => [node.id, node]));
    const rects = new Map<string, Rect>();
    for (const node of nodes) {
        const { x, y } = getAbsolutePosition(node, lookup);
        const { width, height } = sizeOf(node);
        rects.set(node.id, { left: x, top: y, right: x + width, bottom: y + height });
    }
    const solid = nodes.filter((node) => node.type !== "group");
    const hits: { edge: string; node: string }[] = [];
    for (const edge of edges) {
        const from = rects.get(edge.source);
        const to = rects.get(edge.target);
        if (!from || !to || edge.source === edge.target) continue;
        const [pickedFrom, pickedTo] = pickSides(from, to, "horizontal");
        const startSide = sideOfHandle(edge.sourceHandle) ?? pickedFrom;
        const endSide = sideOfHandle(edge.targetHandle) ?? pickedTo;
        // A step line with planned corners runs through those corners
        const bends = edge.data.line.shape === "smooth-step" ? edge.data.line.bendPoints : [];
        const points = bends.length
            ? [sidePoint(from, startSide), ...bends, sidePoint(to, endSide)]
            : sampleLine(
                  edge.data.line.shape,
                  sidePoint(from, startSide),
                  startSide,
                  sidePoint(to, endSide),
                  endSide,
              );
        for (const node of solid) {
            if (node.id === edge.source || node.id === edge.target) continue;
            const bare = rects.get(node.id)!;
            // A line that only brushes the edge of a node still looks like it runs through it
            const rect = {
                left: bare.left - HIT_MARGIN,
                top: bare.top - HIT_MARGIN,
                right: bare.right + HIT_MARGIN,
                bottom: bare.bottom + HIT_MARGIN,
            };
            for (let i = 1; i < points.length; i += 1) {
                if (segmentHitsRect(points[i - 1], points[i], rect)) {
                    hits.push({ edge: `${edge.source}>${edge.target}`, node: node.id });
                    break;
                }
            }
        }
    }
    return hits;
}

export function countEdgeNodeHits(
    nodes: readonly DiagramNode[],
    edges: readonly DiagramEdge[],
): number {
    return findEdgeNodeHits(nodes, edges).length;
}

// Counts boxes that sit on top of each other without one wrapping the other
function countOverlaps(nodes: readonly DiagramNode[]) {
    const lookup = new Map(nodes.map((node) => [node.id, node]));
    const rects = nodes.map((node) => {
        const { x, y } = getAbsolutePosition(node, lookup);
        const { width, height } = sizeOf(node);
        return { node, left: x, top: y, right: x + width, bottom: y + height };
    });
    const wraps = (inner: DiagramNode, outer: DiagramNode) => {
        for (let id = inner.parentId; id; id = lookup.get(id)?.parentId) {
            if (id === outer.id) return true;
        }
        return false;
    };
    let count = 0;
    for (let i = 0; i < rects.length; i += 1) {
        for (let j = i + 1; j < rects.length; j += 1) {
            const a = rects[i];
            const b = rects[j];
            if (wraps(a.node, b.node) || wraps(b.node, a.node)) continue;
            if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
                count += 1;
            }
        }
    }
    return count;
}

const REPAIR_MAX_NODES = 140;

// Moves a node sideways out of the way of a line that runs through it
// A move is kept only when the diagram gets better and nothing starts to overlap
// Area of all groups so a fix that stretches a group has a price
function groupArea(nodes: readonly DiagramNode[]) {
    let total = 0;
    for (const node of nodes) {
        if (node.type !== "group") continue;
        const { width, height } = sizeOf(node);
        total += width * height;
    }
    return total;
}

// Every try prices the whole drawing so the number of tries is capped to keep an import quick
const REPAIR_MAX_TRIES = 1200;

// Growing groups by about this much area is as bad as one line through a node
const GROUP_AREA_PER_HIT = 100000;

function repairLineHits(
    nodes: DiagramNode[],
    edges: readonly DiagramEdge[],
    direction: AutoLayoutDirection,
): DiagramNode[] {
    if (nodes.length > REPAIR_MAX_NODES) return nodes;
    const horizontal = direction === "horizontal";
    const routedFor = (list: DiagramNode[]) => routeEdges(list, edges, direction, null);
    let budget = REPAIR_MAX_TRIES;
    // Lines that run straight now should stay straight so the flow keeps its tidy rows
    const crossCentre = (list: DiagramNode[]) => {
        const lookup = new Map(list.map((node) => [node.id, node]));
        return (id: string) => {
            const node = lookup.get(id)!;
            const { x, y } = getAbsolutePosition(node, lookup);
            const { width, height } = sizeOf(node);
            return horizontal ? y + height / 2 : x + width / 2;
        };
    };
    const straightAtStart = edges.filter((edge) => {
        const at = crossCentre(nodes);
        return Math.abs(at(edge.source) - at(edge.target)) <= 8;
    });
    const bentNow = (list: DiagramNode[]) => {
        const at = crossCentre(list);
        return straightAtStart.filter((edge) => Math.abs(at(edge.source) - at(edge.target)) > 8)
            .length;
    };
    const cost = (list: DiagramNode[]) => {
        budget -= 1;
        const routed = routedFor(list);
        return (
            countEdgeNodeHits(list, routed) +
            countEdgeCrossings(list, routed) * 0.75 +
            countOverlaps(list) * 50 +
            bentNow(list) * 0.6 +
            groupArea(list) / GROUP_AREA_PER_HIT
        );
    };
    let current = nodes;
    let best = cost(current);
    for (let round = 0; round < 24 && best >= 1 && budget > 0; round += 1) {
        const hits = findEdgeNodeHits(current, routedFor(current));
        if (hits.length === 0) break;
        let improved = false;
        for (const hit of hits) {
            const [source, target] = hit.edge.split(">");
            // The node in the way or either end of the line may be the one to move
            const movers = [hit.node, source, target].filter(
                (id, index, list) => list.indexOf(id) === index,
            );
            let choice: { list: DiagramNode[]; cost: number; distance: number } | null = null;
            for (const id of movers) {
                const mover = current.find((node) => node.id === id);
                if (!mover || mover.type === "group" || isLocked(mover)) continue;
                for (const sign of [-1, 1]) {
                    for (let distance = 16; distance <= 384 && budget > 0; distance += 16) {
                        const moved = fitGroupsToChildren(
                            current.map((node) =>
                                node.id === id
                                    ? {
                                          ...node,
                                          position: {
                                              x:
                                                  node.position.x +
                                                  (horizontal ? 0 : sign * distance),
                                              y:
                                                  node.position.y +
                                                  (horizontal ? sign * distance : 0),
                                          },
                                      }
                                    : node,
                            ) as DiagramNode[],
                        );
                        const next = cost(moved);
                        if (next >= best) continue;
                        const better =
                            !choice ||
                            next < choice.cost ||
                            (next === choice.cost && distance < choice.distance);
                        if (better) choice = { list: moved, cost: next, distance };
                        // The first distance that helps is the smallest one for this side
                        break;
                    }
                }
            }
            if (choice) {
                current = choice.list;
                best = choice.cost;
                improved = true;
            }
        }
        if (!improved) break;
    }
    return current;
}

// One click layout tries both directions and keeps the one whose overall shape is closest to
// a wide landscape screen so a long chain runs left to right and a wide fan out runs top to bottom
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
    const score = (result: { nodes: DiagramNode[]; edges: DiagramEdge[] }) => {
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
        const shape = Math.abs(Math.log((right - left) / (bottom - top) / 2));
        // Lines through nodes and lines that cross are worse than a slightly odd shape
        return (
            shape +
            countEdgeNodeHits(result.nodes, result.edges) +
            countEdgeCrossings(result.nodes, result.edges) * 0.75
        );
    };
    // Reading order favours left to right so it gets a small head start
    return score(candidates[0]) - 0.2 <= score(candidates[1]) ? candidates[0] : candidates[1];
}
