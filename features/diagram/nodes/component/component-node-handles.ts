import { Position } from "@xyflow/react";
import type { CSSProperties } from "react";
import type { ComponentNodeShape } from "./component-node.types";

export type ComponentConnectionHandle = {
    id: string;
    position: Position;
    style?: CSSProperties;
};

const edgeOffsets = [25, 50, 75] as const;

function handleId(position: Position, offset: (typeof edgeOffsets)[number]) {
    if (offset === 50) return position;
    return `${position}-${offset === 25 ? "start" : "end"}`;
}

const rectangleHandles: readonly ComponentConnectionHandle[] = [
    ...edgeOffsets.map((offset) => ({
        id: handleId(Position.Top, offset),
        position: Position.Top,
        style: { left: `${offset}%` },
    })),
    ...edgeOffsets.map((offset) => ({
        id: handleId(Position.Right, offset),
        position: Position.Right,
        style: { top: `${offset}%` },
    })),
    ...edgeOffsets.map((offset) => ({
        id: handleId(Position.Bottom, offset),
        position: Position.Bottom,
        style: { left: `${offset}%` },
    })),
    ...edgeOffsets.map((offset) => ({
        id: handleId(Position.Left, offset),
        position: Position.Left,
        style: { top: `${offset}%` },
    })),
];

const circleHandles: readonly ComponentConnectionHandle[] = [
    { id: Position.Top, position: Position.Top },
    { id: Position.Right, position: Position.Right },
    { id: Position.Bottom, position: Position.Bottom },
    { id: Position.Left, position: Position.Left },
];

export function getComponentConnectionHandles(
    shape: ComponentNodeShape,
): readonly ComponentConnectionHandle[] {
    return shape === "circle" ? circleHandles : rectangleHandles;
}

/**
 * A database table connects through its columns, plus one point on each side of its header for
 * links to the table as a whole. Frame points along the body would sit on top of the column
 * points, so a table has none.
 */
export function getTableConnectionHandles(
    collapsed: boolean,
): readonly ComponentConnectionHandle[] {
    const top = collapsed ? "50%" : 24;
    return [
        { id: Position.Left, position: Position.Left, style: { top } },
        { id: Position.Right, position: Position.Right, style: { top } },
    ];
}
