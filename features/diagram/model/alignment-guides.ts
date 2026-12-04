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

export type NodeAlignment = {
    position: XYPosition;
    vertical: AlignmentLine[];
    horizontal: AlignmentLine[];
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
    sourceAnchors: readonly number[],
    targets: readonly { coordinate: number; box: NodeBox }[],
    threshold: number,
): AnchorMatch | undefined {
    let closest: AnchorMatch | undefined;

    for (const source of sourceAnchors) {
        for (const target of targets) {
            const delta = target.coordinate - source;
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

    for (const coordinate of sourceAnchors) {
        const matchingTargets = targets.filter((box) =>
            getAnchors(box, axis).some((anchor) => Math.abs(anchor - coordinate) < 0.01),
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

    const xMatch = findClosestMatch(
        getAnchors(draggedBox, "x"),
        otherBoxes.flatMap((box) => [
            { coordinate: box.x, box },
            { coordinate: box.x + box.width / 2, box },
            { coordinate: box.x + box.width, box },
        ]),
        threshold,
    );
    const yMatch = findClosestMatch(
        getAnchors(draggedBox, "y"),
        otherBoxes.flatMap((box) => [
            { coordinate: box.y, box },
            { coordinate: box.y + box.height / 2, box },
            { coordinate: box.y + box.height, box },
        ]),
        threshold,
    );
    if (!xMatch && !yMatch) return null;

    const position = {
        x: draggedBox.x + (xMatch?.delta ?? 0),
        y: draggedBox.y + (yMatch?.delta ?? 0),
    };
    const snappedBox = { ...draggedBox, ...position };
    const padding = 16;

    return {
        position,
        vertical: xMatch ? collectAlignmentLines(snappedBox, otherBoxes, "x", padding) : [],
        horizontal: yMatch ? collectAlignmentLines(snappedBox, otherBoxes, "y", padding) : [],
    };
}
