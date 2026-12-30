import type { Node } from "@xyflow/react";
import type { ComponentIconName } from "../component/component-node-icons";
import type { GroupColor } from "./group-node.colors";

export type GroupNodeData = {
    title: string;
    description: string;
    color: GroupColor;
    transparent: boolean;
    // Set once the user resizes the group by hand: it then only grows to fit its children.
    fixedSize: boolean;
    locked: boolean;
    // Drawn in front of the title
    icon: ComponentIconName | null;
    // A frame stays on the canvas with nothing inside it and lies behind everything else
    frame: boolean;
};

export type GroupNode = Node<GroupNodeData, "group">;
