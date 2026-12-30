import type { XYPosition } from "@xyflow/react";
import { nanoid } from "nanoid";
import { DEFAULT_GROUP_COLOR, type GroupColor } from "./group-node.colors";
import type { ComponentIconName } from "../component/component-node-icons";
import { DEFAULT_GROUP_TITLE, FRAME_Z_INDEX, GROUP_NODE_TYPE } from "./group-node.constants";
import { groupNodeSchema } from "./group-node.schema";
import type { GroupNode } from "./group-node.types";

type CreateGroupNodeInput = {
    id?: string;
    position: XYPosition;
    width: number;
    height: number;
    parentId?: string;
    title?: string;
    description?: string;
    color?: GroupColor;
    transparent?: boolean;
    fixedSize?: boolean;
    locked?: boolean;
    icon?: ComponentIconName | null;
    frame?: boolean;
};

export function createGroupNode({
    id,
    position,
    width,
    height,
    parentId,
    title = DEFAULT_GROUP_TITLE,
    description = "",
    color = DEFAULT_GROUP_COLOR,
    transparent = false,
    fixedSize = false,
    locked = false,
    icon = null,
    frame = false,
}: CreateGroupNodeInput): GroupNode {
    return {
        id: id ?? nanoid(),
        type: GROUP_NODE_TYPE,
        position,
        width,
        height,
        ...(parentId ? { parentId } : {}),
        ...(locked ? { draggable: false } : {}),
        ...(frame ? { zIndex: FRAME_Z_INDEX } : {}),
        data: {
            title: title.trim() || DEFAULT_GROUP_TITLE,
            description: description.trim(),
            color,
            transparent,
            fixedSize,
            locked,
            icon,
            frame,
        },
    };
}

export function normalizeGroupNode(value: unknown): GroupNode | null {
    const parsed = groupNodeSchema.safeParse(value);
    if (!parsed.success) return null;

    return parsed.data.data.frame ? { ...parsed.data, zIndex: FRAME_Z_INDEX } : parsed.data;
}
