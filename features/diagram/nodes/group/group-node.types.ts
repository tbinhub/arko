import type { Node } from "@xyflow/react";
import type { GroupColor } from "./group-node.colors";

export type GroupNodeData = {
    title: string;
    description: string;
    color: GroupColor;
    transparent: boolean;
    // Set once the user resizes the group by hand: it then only grows to fit its children.
    fixedSize: boolean;
    locked: boolean;
};

export type GroupNode = Node<GroupNodeData, "group">;
