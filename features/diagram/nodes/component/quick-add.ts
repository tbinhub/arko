import type { DiagramEdge, DiagramNode } from "@/features/diagram/model/types";

export type QuickAddSide = "left" | "right" | "top" | "bottom";

// Space between a node and the node added beside it
const QUICK_ADD_GAP = 140;
// Space kept between nodes that stack beside each other
const QUICK_ADD_STACK_GAP = 40;
const MAX_STEPS = 24;

export const oppositeSide: Record<QuickAddSide, QuickAddSide> = {
    left: "right",
    right: "left",
    top: "bottom",
    bottom: "top",
};

type Rect = { left: number; top: number; right: number; bottom: number };

function absoluteRect(node: DiagramNode, byId: ReadonlyMap<string, DiagramNode>): Rect {
    let x = node.position.x;
    let y = node.position.y;
    for (let at = node.parentId; at; at = byId.get(at)?.parentId) {
        const parent = byId.get(at);
        if (!parent) break;
        x += parent.position.x;
        y += parent.position.y;
    }
    const width = node.width ?? node.measured?.width ?? 0;
    const height = node.height ?? node.measured?.height ?? 0;
    return { left: x, top: y, right: x + width, bottom: y + height };
}

function overlaps(a: Rect, b: Rect) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

// Finds the free spot beside a node where a new node of the same size would go
// The first try sits straight out from the side and later tries stack up and down or left and
// right of it so a node that already has neighbours gets the next free place in the row
// A row of nodes on one side is spread evenly and centred on the node they grow from, so two
// sit either side of its middle and three put the second one level with it
export function findQuickAddSlot(
    nodes: readonly DiagramNode[],
    sourceId: string,
    side: QuickAddSide,
    edges: readonly DiagramEdge[] = [],
): {
    rect: Rect;
    position: { x: number; y: number };
    // Distance of the new node from the top left corner of the source
    offset: { x: number; y: number };
    width: number;
    height: number;
    // Nodes already on that side that shift to keep the row centred
    moves: { id: string; position: { x: number; y: number } }[];
} | null {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const source = byId.get(sourceId);
    if (!source) return null;
    const width = source.width ?? source.measured?.width ?? 0;
    const height = source.height ?? source.measured?.height ?? 0;
    if (!width || !height) return null;
    const from = absoluteRect(source, byId);
    const others = nodes
        .filter((node) => node.id !== sourceId && node.type !== "group")
        .map((node) => absoluteRect(node, byId));

    const across = side === "left" || side === "right";
    const baseLeft =
        side === "right"
            ? from.right + QUICK_ADD_GAP
            : side === "left"
              ? from.left - QUICK_ADD_GAP - width
              : from.left;
    const baseTop =
        side === "bottom"
            ? from.bottom + QUICK_ADD_GAP
            : side === "top"
              ? from.top - QUICK_ADD_GAP - height
              : from.top;
    const pitch = (across ? height : width) + QUICK_ADD_STACK_GAP;

    let parentLeft = 0;
    let parentTop = 0;
    if (source.parentId) {
        const parent = byId.get(source.parentId);
        if (parent) {
            const box = absoluteRect(parent, byId);
            parentLeft = box.left;
            parentTop = box.top;
        }
    }
    const siblings = edges
        .filter((edge) => edge.source === sourceId)
        .map((edge) => byId.get(edge.target))
        .filter(
            (node): node is DiagramNode =>
                node !== undefined &&
                node.id !== sourceId &&
                node.type !== "group" &&
                node.parentId === source.parentId &&
                !node.data.locked,
        )
        .map((node) => ({ node, rect: absoluteRect(node, byId) }))
        // Only the nodes that already lie out on this side belong to the row
        .filter(({ rect }) =>
            side === "right"
                ? rect.left >= from.right
                : side === "left"
                  ? rect.right <= from.left
                  : side === "bottom"
                    ? rect.top >= from.bottom
                    : rect.bottom <= from.top,
        )
        .sort((a, b) => (across ? a.rect.top - b.rect.top : a.rect.left - b.rect.left));
    if (siblings.length) {
        const sizeOf = (rect: Rect) => (across ? rect.bottom - rect.top : rect.right - rect.left);
        const newSize = across ? height : width;
        const total =
            siblings.reduce((sum, item) => sum + sizeOf(item.rect), 0) +
            newSize +
            QUICK_ADD_STACK_GAP * siblings.length;
        const middle = across ? (from.top + from.bottom) / 2 : (from.left + from.right) / 2;
        let cursor = middle - total / 2;
        const moves = siblings.map(({ node, rect }) => {
            const place = across ? { x: rect.left, y: cursor } : { x: cursor, y: rect.top };
            cursor += sizeOf(rect) + QUICK_ADD_STACK_GAP;
            return { id: node.id, position: { x: place.x - parentLeft, y: place.y - parentTop } };
        });
        // The new node lines up with the row it joins
        const left = across ? siblings[0].rect.left : cursor;
        const top = across ? cursor : siblings[0].rect.top;
        const rect = { left, top, right: left + width, bottom: top + height };
        return {
            rect,
            position: { x: left - parentLeft, y: top - parentTop },
            offset: { x: left - from.left, y: top - from.top },
            width,
            height,
            moves,
        };
    }

    for (let step = 0; step < MAX_STEPS; step += 1) {
        // 0, +1, -1, +2, -2 and so on
        const turn = step === 0 ? 0 : step % 2 === 1 ? (step + 1) / 2 : -step / 2;
        const left = baseLeft + (across ? 0 : turn * pitch);
        const top = baseTop + (across ? turn * pitch : 0);
        const rect = { left, top, right: left + width, bottom: top + height };
        const padded = {
            left: rect.left - 8,
            top: rect.top - 8,
            right: rect.right + 8,
            bottom: rect.bottom + 8,
        };
        if (others.some((other) => overlaps(padded, other))) continue;
        return {
            rect,
            position: { x: rect.left - parentLeft, y: rect.top - parentTop },
            offset: { x: rect.left - from.left, y: rect.top - from.top },
            width,
            height,
            moves: [],
        };
    }
    return null;
}
