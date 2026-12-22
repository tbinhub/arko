import type { XYPosition } from "@xyflow/react";

export type AlignmentNode = {
    id: string;
    position: XYPosition;
    width?: number;
    height?: number;
    measured?: { width?: number; height?: number };
    hidden?: boolean;
};

export type AlignmentLine = {
    coordinate: number;
    start: number;
    end: number;
};

// One gap that matches another gap, drawn as a measured line between two nodes
export type SpacingSegment = {
    axis: "x" | "y";
    start: number;
    end: number;
    // Where the line sits across the other axis
    cross: number;
};

export type NodeAlignment = {
    position: XYPosition;
    vertical: AlignmentLine[];
    horizontal: AlignmentLine[];
    spacing: SpacingSegment[];
};

type NodeBox = {
    x: number;
    y: number;
    width: number;
    height: number;
};

type AnchorMatch = {
    delta: number;
};

function getNodeBox(node: AlignmentNode): NodeBox | null {
    const width = node.width ?? node.measured?.width;
    const height = node.height ?? node.measured?.height;
    if (!width || !height) return null;

    return { x: node.position.x, y: node.position.y, width, height };
}

function findClosestMatch(
    source: NodeBox,
    targets: readonly NodeBox[],
    axis: "x" | "y",
    threshold: number,
): AnchorMatch | undefined {
    let closest: AnchorMatch | undefined;
    const sourceAnchors = getAnchors(source, axis);

    for (const [index, sourceAnchor] of sourceAnchors.entries()) {
        for (const target of targets) {
            const targetAnchor = getAnchors(target, axis)[index];
            const delta = targetAnchor - sourceAnchor;
            if (Math.abs(delta) > threshold) continue;
            if (!closest || Math.abs(delta) < Math.abs(closest.delta)) {
                closest = { delta };
            }
        }
    }

    return closest;
}

function extendLine(start: number, end: number, padding: number) {
    return { start: Math.min(start, end) - padding, end: Math.max(start, end) + padding };
}

function getAnchors(box: NodeBox, axis: "x" | "y") {
    const start = box[axis];
    const size = axis === "x" ? box.width : box.height;
    return [start, start + size / 2, start + size] as const;
}

function collectAlignmentLines(
    source: NodeBox,
    targets: readonly NodeBox[],
    axis: "x" | "y",
    padding: number,
) {
    const sourceAnchors = getAnchors(source, axis);
    const lines = new Map<number, AlignmentLine>();

    for (const [index, coordinate] of sourceAnchors.entries()) {
        const matchingTargets = targets.filter(
            (box) => Math.abs(getAnchors(box, axis)[index] - coordinate) < 0.01,
        );
        if (!matchingTargets.length) continue;

        const perpendicularStart = axis === "x" ? source.y : source.x;
        const perpendicularEnd = perpendicularStart + (axis === "x" ? source.height : source.width);
        const targetStarts = matchingTargets.map((box) => (axis === "x" ? box.y : box.x));
        const targetEnds = matchingTargets.map((box) =>
            axis === "x" ? box.y + box.height : box.x + box.width,
        );
        const span = extendLine(
            Math.min(perpendicularStart, ...targetStarts),
            Math.max(perpendicularEnd, ...targetEnds),
            padding,
        );
        lines.set(coordinate, { coordinate, ...span });
    }

    return [...lines.values()];
}

type Spacing = { delta: number; segments: SpacingSegment[] };

// Looks for a spot along one axis where the gap next to the dragged node equals a gap that is
// already there, either between its two neighbours or repeating the gap of a pair beside it
function findSpacing(
    box: NodeBox,
    others: readonly NodeBox[],
    axis: "x" | "y",
    threshold: number,
): Spacing | null {
    const cross = axis === "x" ? "y" : "x";
    const size = axis === "x" ? "width" : "height";
    const crossSize = axis === "x" ? "height" : "width";
    const lineAt = box[cross] + box[crossSize] / 2;
    const beside = others
        .filter(
            (other) =>
                other[cross] < box[cross] + box[crossSize] &&
                other[cross] + other[crossSize] > box[cross],
        )
        .sort((a, b) => a[axis] - b[axis]);
    const before = beside.filter((other) => other[axis] + other[size] <= box[axis] + 0.01);
    const after = beside.filter((other) => other[axis] >= box[axis] + box[size] - 0.01);
    const near = before.at(-1);
    const next = after[0];
    const segment = (start: number, end: number): SpacingSegment => ({
        axis,
        start,
        end,
        cross: lineAt,
    });
    const candidates: Spacing[] = [];

    if (near && next) {
        const gapBefore = box[axis] - (near[axis] + near[size]);
        const gapAfter = next[axis] - (box[axis] + box[size]);
        const delta = (gapAfter - gapBefore) / 2;
        const gap = (gapBefore + gapAfter) / 2;
        const start = near[axis] + near[size];
        if (Math.abs(delta) <= threshold && gap > 0) {
            candidates.push({
                delta,
                segments: [segment(start, start + gap), segment(next[axis] - gap, next[axis])],
            });
        }
    }
    const far = before.at(-2);
    if (near && far) {
        const gap = near[axis] - (far[axis] + far[size]);
        const wanted = near[axis] + near[size] + gap;
        const delta = wanted - box[axis];
        if (Math.abs(delta) <= threshold && gap > 0) {
            candidates.push({
                delta,
                segments: [
                    segment(far[axis] + far[size], near[axis]),
                    segment(near[axis] + near[size], wanted),
                ],
            });
        }
    }
    const nextButOne = after[1];
    if (next && nextButOne) {
        const gap = nextButOne[axis] - (next[axis] + next[size]);
        const wanted = next[axis] - gap - box[size];
        const delta = wanted - box[axis];
        if (Math.abs(delta) <= threshold && gap > 0) {
            candidates.push({
                delta,
                segments: [
                    segment(wanted + box[size], next[axis]),
                    segment(next[axis] + next[size], nextButOne[axis]),
                ],
            });
        }
    }
    candidates.sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta));
    return candidates[0] ?? null;
}

export function getNodeAlignment(
    draggedNode: AlignmentNode,
    nodes: readonly AlignmentNode[],
    threshold: number,
): NodeAlignment | null {
    const draggedBox = getNodeBox(draggedNode);
    if (!draggedBox) return null;

    const otherBoxes = nodes
        .filter((node) => node.id !== draggedNode.id && !node.hidden)
        .map(getNodeBox)
        .filter((box): box is NodeBox => box !== null);
    if (!otherBoxes.length) return null;

    const xAlign = findClosestMatch(draggedBox, otherBoxes, "x", threshold);
    const yAlign = findClosestMatch(draggedBox, otherBoxes, "y", threshold);

    // An edge or middle line and an equal gap can both pull on one axis. They stay together when
    // they agree, and the nearer one wins when they do not so the node never jumps between them.
    function settle(match: AnchorMatch | undefined, spacing: Spacing | null) {
        if (match && spacing) {
            if (Math.abs(match.delta - spacing.delta) < 0.5)
                return { match, spacing, delta: match.delta };
            return Math.abs(match.delta) <= Math.abs(spacing.delta)
                ? { match, spacing: null, delta: match.delta }
                : { match: undefined, spacing, delta: spacing.delta };
        }
        return { match, spacing, delta: (match ?? spacing)?.delta ?? 0 };
    }

    const yAligned = { ...draggedBox, y: draggedBox.y + (yAlign?.delta ?? 0) };
    const x = settle(xAlign, findSpacing(yAligned, otherBoxes, "x", threshold));
    const xSettled = { ...draggedBox, x: draggedBox.x + x.delta };
    const y = settle(yAlign, findSpacing(xSettled, otherBoxes, "y", threshold));
    const xMatch = x.match;
    const yMatch = y.match;
    const xSpacing = x.spacing;
    const ySpacing = y.spacing;
    if (!xMatch && !yMatch && !xSpacing && !ySpacing) return null;

    const position = { x: draggedBox.x + x.delta, y: draggedBox.y + y.delta };
    const snappedBox = { ...draggedBox, ...position };
    const padding = 16;

    return {
        position,
        vertical: xMatch ? collectAlignmentLines(snappedBox, otherBoxes, "x", padding) : [],
        horizontal: yMatch ? collectAlignmentLines(snappedBox, otherBoxes, "y", padding) : [],
        spacing: [...(xSpacing?.segments ?? []), ...(ySpacing?.segments ?? [])].map((item) =>
            // The line sits across the dragged node so it moves with the final position
            item.axis === "x"
                ? { ...item, cross: snappedBox.y + snappedBox.height / 2 }
                : { ...item, cross: snappedBox.x + snappedBox.width / 2 },
        ),
    };
}
