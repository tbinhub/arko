import type { XYPosition } from "@xyflow/react";
import { nanoid } from "nanoid";
import { SHAPE_NODE_TYPE, shapeKindDefinitions, type ShapeKind } from "./shape-node.constants";
import { shapeNodeDataSchema, shapeNodeSchema } from "./shape-node.schema";
import type { ShapeNode, ShapeNodeData } from "./shape-node.types";

export function createShapeNodeData(
    kind: ShapeKind,
    overrides: Partial<ShapeNodeData> = {},
): ShapeNodeData {
    const definition = shapeKindDefinitions[kind];
    return normalizeShapeNodeData({
        kind,
        text: kind === "text" ? "Content" : "",
        preset: "default",
        backgroundColor: null,
        backgroundTransparent: false,
        borderColor: null,
        borderStyle: "solid",
        borderWidth: 2,
        shadow: false,
        textColor: null,
        fontSize: definition.fontSize,
        align: kind === "text" ? "left" : "center",
        bold: false,
        locked: false,
        ...overrides,
    });
}

export function normalizeShapeNodeData(value: unknown): ShapeNodeData {
    return shapeNodeDataSchema.parse(value);
}

export function createShapeNode(
    kind: ShapeKind,
    position: XYPosition,
    {
        id,
        width,
        height,
        parentId,
        data,
    }: {
        id?: string;
        width?: number;
        height?: number;
        parentId?: string;
        data?: Partial<ShapeNodeData>;
    } = {},
): ShapeNode {
    const definition = shapeKindDefinitions[kind];
    const nodeData = createShapeNodeData(kind, data);
    return {
        id: id ?? nanoid(),
        type: SHAPE_NODE_TYPE,
        position,
        width: width ?? definition.width,
        height: height ?? definition.height,
        ...(parentId ? { parentId } : {}),
        ...(nodeData.locked ? { draggable: false } : {}),
        data: nodeData,
    };
}

export function normalizeShapeNode(value: unknown): ShapeNode | null {
    const parsed = shapeNodeSchema.safeParse(value);
    if (!parsed.success) return null;

    return parsed.data.data.locked ? { ...parsed.data, draggable: false } : parsed.data;
}
