import { Position, type XYPosition } from "@xyflow/react";
import type { ConnectionBendPoint } from "./connection-edge.types";

const ROUTE_OFFSET = 24;
const CORNER_RADIUS = 14;

export type SmoothStepEndpoints = {
    sourceX: number;
    sourceY: number;
    sourcePosition: Position;
    targetX: number;
    targetY: number;
    targetPosition: Position;
};

export type SmoothStepSegment = {
    index: number;
    orientation: "horizontal" | "vertical";
    center: XYPosition;
    length: number;
};

export type SmoothStepRoute = {
    path: string;
    labelX: number;
    labelY: number;
    points: XYPosition[];
    segments: SmoothStepSegment[];
};

function isHorizontalPosition(position: Position) {
    return position === Position.Left || position === Position.Right;
}

function direction(position: Position) {
    if (position === Position.Left) return { x: -1, y: 0 };
    if (position === Position.Right) return { x: 1, y: 0 };
    if (position === Position.Top) return { x: 0, y: -1 };
    return { x: 0, y: 1 };
}

function offsetPoint(point: XYPosition, position: Position) {
    const vector = direction(position);
    return {
        x: point.x + vector.x * ROUTE_OFFSET,
        y: point.y + vector.y * ROUTE_OFFSET,
    };
}

function samePoint(a: XYPosition, b: XYPosition) {
    return a.x === b.x && a.y === b.y;
}

function isCollinear(a: XYPosition, b: XYPosition, c: XYPosition) {
    return (a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y);
}

export function normalizeOrthogonalRoute(points: readonly XYPosition[]) {
    const unique = points.filter(
        (point, index) => index === 0 || !samePoint(points[index - 1], point),
    );
    const normalized: XYPosition[] = [];

    for (const point of unique) {
        while (
            normalized.length >= 2 &&
            isCollinear(normalized.at(-2)!, normalized.at(-1)!, point)
        ) {
            normalized.pop();
        }
        normalized.push({ ...point });
    }

    return normalized;
}

function createDefaultRoute(endpoints: SmoothStepEndpoints) {
    const source = { x: endpoints.sourceX, y: endpoints.sourceY };
    const target = { x: endpoints.targetX, y: endpoints.targetY };
    const sourceGap = offsetPoint(source, endpoints.sourcePosition);
    const targetGap = offsetPoint(target, endpoints.targetPosition);
    const sourceHorizontal = isHorizontalPosition(endpoints.sourcePosition);
    const targetHorizontal = isHorizontalPosition(endpoints.targetPosition);

    if (sourceHorizontal && targetHorizontal) {
        const centerX =
            endpoints.sourcePosition !== endpoints.targetPosition
                ? (sourceGap.x + targetGap.x) / 2
                : endpoints.sourcePosition === Position.Right
                  ? Math.max(sourceGap.x, targetGap.x) + ROUTE_OFFSET
                  : Math.min(sourceGap.x, targetGap.x) - ROUTE_OFFSET;
        return normalizeOrthogonalRoute([
            source,
            sourceGap,
            { x: centerX, y: sourceGap.y },
            { x: centerX, y: targetGap.y },
            targetGap,
            target,
        ]);
    }

    if (!sourceHorizontal && !targetHorizontal) {
        const centerY =
            endpoints.sourcePosition !== endpoints.targetPosition
                ? (sourceGap.y + targetGap.y) / 2
                : endpoints.sourcePosition === Position.Bottom
                  ? Math.max(sourceGap.y, targetGap.y) + ROUTE_OFFSET
                  : Math.min(sourceGap.y, targetGap.y) - ROUTE_OFFSET;
        return normalizeOrthogonalRoute([
            source,
            sourceGap,
            { x: sourceGap.x, y: centerY },
            { x: targetGap.x, y: centerY },
            targetGap,
            target,
        ]);
    }

    const corner = sourceHorizontal
        ? { x: targetGap.x, y: sourceGap.y }
        : { x: sourceGap.x, y: targetGap.y };
    return normalizeOrthogonalRoute([source, sourceGap, corner, targetGap, target]);
}

function restoreRoute(endpoints: SmoothStepEndpoints, bendPoints: readonly ConnectionBendPoint[]) {
    if (bendPoints.length === 0) return createDefaultRoute(endpoints);

    const source = { x: endpoints.sourceX, y: endpoints.sourceY };
    const target = { x: endpoints.targetX, y: endpoints.targetY };
    const restored = [source, ...bendPoints.map((point) => ({ ...point })), target];
    const first = restored[1];
    const last = restored.at(-2)!;

    if (isHorizontalPosition(endpoints.sourcePosition)) first.y = source.y;
    else first.x = source.x;
    if (isHorizontalPosition(endpoints.targetPosition)) last.y = target.y;
    else last.x = target.x;

    return normalizeOrthogonalRoute(restored);
}

function distance(a: XYPosition, b: XYPosition) {
    return Math.hypot(b.x - a.x, b.y - a.y);
}

function pointAtHalfLength(points: readonly XYPosition[]) {
    const lengths = points.slice(1).map((point, index) => distance(points[index], point));
    const halfLength = lengths.reduce((total, length) => total + length, 0) / 2;
    let traversed = 0;

    for (let index = 0; index < lengths.length; index += 1) {
        const length = lengths[index];
        if (traversed + length >= halfLength) {
            const start = points[index];
            const end = points[index + 1];
            const ratio = length === 0 ? 0 : (halfLength - traversed) / length;
            return {
                x: start.x + (end.x - start.x) * ratio,
                y: start.y + (end.y - start.y) * ratio,
            };
        }
        traversed += length;
    }

    return points.at(-1) ?? { x: 0, y: 0 };
}

function roundedPath(points: readonly XYPosition[]) {
    let path = `M${points[0].x},${points[0].y}`;

    for (let index = 1; index < points.length - 1; index += 1) {
        const previous = points[index - 1];
        const current = points[index];
        const next = points[index + 1];
        const beforeLength = distance(previous, current);
        const afterLength = distance(current, next);
        const radius = Math.min(CORNER_RADIUS, beforeLength / 2, afterLength / 2);
        const before = {
            x: current.x + ((previous.x - current.x) / beforeLength) * radius,
            y: current.y + ((previous.y - current.y) / beforeLength) * radius,
        };
        const after = {
            x: current.x + ((next.x - current.x) / afterLength) * radius,
            y: current.y + ((next.y - current.y) / afterLength) * radius,
        };
        path += ` L${before.x},${before.y} Q${current.x},${current.y} ${after.x},${after.y}`;
    }

    const target = points.at(-1)!;
    return `${path} L${target.x},${target.y}`;
}

function getSegments(points: readonly XYPosition[]) {
    return points.slice(1).flatMap((end, index): SmoothStepSegment[] => {
        const start = points[index];
        const length = distance(start, end);
        if (length === 0) return [];
        return [
            {
                index,
                orientation: start.y === end.y ? "horizontal" : "vertical",
                center: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
                length,
            },
        ];
    });
}

export function getSmoothStepRoute(
    endpoints: SmoothStepEndpoints,
    bendPoints: readonly ConnectionBendPoint[],
): SmoothStepRoute {
    const points = restoreRoute(endpoints, bendPoints);
    const center = pointAtHalfLength(points);
    return {
        path: roundedPath(points),
        labelX: center.x,
        labelY: center.y,
        points,
        segments: getSegments(points),
    };
}

function shiftedTerminalRoute(
    points: readonly XYPosition[],
    segmentIndex: number,
    position: XYPosition,
    endpoints: SmoothStepEndpoints,
) {
    const start = points[segmentIndex];
    const end = points[segmentIndex + 1];
    const horizontal = start.y === end.y;
    const lastSegmentIndex = points.length - 2;

    if (segmentIndex === 0 && segmentIndex === lastSegmentIndex) {
        const sourceGap = offsetPoint(start, endpoints.sourcePosition);
        const targetGap = offsetPoint(end, endpoints.targetPosition);
        return horizontal
            ? [
                  start,
                  sourceGap,
                  { x: sourceGap.x, y: position.y },
                  { x: targetGap.x, y: position.y },
                  targetGap,
                  end,
              ]
            : [
                  start,
                  sourceGap,
                  { x: position.x, y: sourceGap.y },
                  { x: position.x, y: targetGap.y },
                  targetGap,
                  end,
              ];
    }

    if (segmentIndex === 0) {
        const sourceGap = offsetPoint(start, endpoints.sourcePosition);
        return horizontal
            ? [
                  start,
                  sourceGap,
                  { x: sourceGap.x, y: position.y },
                  { x: end.x, y: position.y },
                  ...points.slice(2),
              ]
            : [
                  start,
                  sourceGap,
                  { x: position.x, y: sourceGap.y },
                  { x: position.x, y: end.y },
                  ...points.slice(2),
              ];
    }

    const targetGap = offsetPoint(end, endpoints.targetPosition);
    return horizontal
        ? [
              ...points.slice(0, -2),
              { x: start.x, y: position.y },
              { x: targetGap.x, y: position.y },
              targetGap,
              end,
          ]
        : [
              ...points.slice(0, -2),
              { x: position.x, y: start.y },
              { x: position.x, y: targetGap.y },
              targetGap,
              end,
          ];
}

export function moveSmoothStepSegment(
    points: readonly XYPosition[],
    segmentIndex: number,
    position: XYPosition,
    endpoints: SmoothStepEndpoints,
) {
    if (segmentIndex < 0 || segmentIndex >= points.length - 1) return [...points];
    if (segmentIndex === 0 || segmentIndex === points.length - 2) {
        return normalizeOrthogonalRoute(
            shiftedTerminalRoute(points, segmentIndex, position, endpoints),
        );
    }

    const next = points.map((point) => ({ ...point }));
    const start = next[segmentIndex];
    const end = next[segmentIndex + 1];
    if (start.y === end.y) start.y = end.y = position.y;
    else start.x = end.x = position.x;
    return normalizeOrthogonalRoute(next);
}
