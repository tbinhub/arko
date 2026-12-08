import type { Node } from "@xyflow/react";
import type { GroupColor } from "./group-node.colors";

export type GroupNodeData = {
    title: string;
    color: GroupColor;
};

export type GroupNode = Node<GroupNodeData, "group">;
