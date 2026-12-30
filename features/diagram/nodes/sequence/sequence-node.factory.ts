import type { Node, XYPosition } from "@xyflow/react";
import { nanoid } from "nanoid";
import { z } from "zod";
import { layoutSequence } from "./sequence-layout";
import {
    createStarterSequence,
    normalizeSequenceData,
    SEQUENCE_NODE_TYPE,
    type SequenceNodeData,
} from "./sequence-model";

export type SequenceNode = Node<SequenceNodeData, "sequence">;

const nodeSchema = z.object({
    id: z.string().min(1),
    type: z.literal(SEQUENCE_NODE_TYPE),
    position: z.object({ x: z.number(), y: z.number() }),
    parentId: z.string().min(1).optional(),
    data: z.record(z.string(), z.unknown()),
});

// The size always follows the content so no caller can pass one
export function createSequenceNode(
    position: XYPosition,
    { id, parentId, data }: { id?: string; parentId?: string; data?: SequenceNodeData } = {},
): SequenceNode {
    const nodeData = data ? normalizeSequenceData(data) : createStarterSequence();
    const { width, height } = layoutSequence(nodeData);
    return {
        id: id ?? nanoid(),
        type: SEQUENCE_NODE_TYPE,
        position,
        width,
        height,
        ...(parentId ? { parentId } : {}),
        ...(nodeData.locked ? { draggable: false } : {}),
        data: nodeData,
    };
}

// A saved size is ignored on purpose because a newer Arko may draw the same steps differently
export function normalizeSequenceNode(value: unknown): SequenceNode | null {
    const parsed = nodeSchema.safeParse(value);
    if (!parsed.success) return null;
    const { id, position, parentId, data } = parsed.data;
    return createSequenceNode(position, { id, parentId, data: normalizeSequenceData(data) });
}
