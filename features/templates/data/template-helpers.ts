import type { Connection } from "@xyflow/react";
import { createConnectionEdgeData } from "@/features/diagram/edges/connection/connection-edge.factory";
import type {
    ConnectionColorPreset,
    ConnectionEdge,
    ConnectionEdgeData,
} from "@/features/diagram/edges/connection/connection-edge.types";
import { createComponentNodeData } from "@/features/diagram/nodes/component/component-node.factory";
import { getRecommendedComponentNodeDimensions } from "@/features/diagram/nodes/component/component-node-sizing";
import { createGroupNode } from "@/features/diagram/nodes/group/group-node.factory";
import type { GroupColor } from "@/features/diagram/nodes/group/group-node.colors";
import type { GroupNode } from "@/features/diagram/nodes/group/group-node.types";
import type {
    ComponentNode,
    CreateComponentNodeDataInput,
} from "@/features/diagram/nodes/component/component-node.types";

export function component(
    id: string,
    x: number,
    y: number,
    input: CreateComponentNodeDataInput,
): ComponentNode {
    const data = createComponentNodeData(input);
    return {
        id,
        type: "component",
        position: { x, y },
        ...getRecommendedComponentNodeDimensions(data),
        data,
    };
}

export type TemplateConnection = Pick<
    Connection,
    "source" | "target" | "sourceHandle" | "targetHandle"
> & {
    id: string;
    label: string;
    preset?: ConnectionColorPreset;
    shape?: ConnectionEdgeData["line"]["shape"];
    animationText?: string;
    animationIcon?: ConnectionEdgeData["animation"]["icon"];
    bendPoints?: ConnectionEdgeData["line"]["bendPoints"];
    bidirectional?: boolean;
};

export function connection({
    id,
    source,
    target,
    sourceHandle,
    targetHandle,
    label,
    preset = "slate",
    shape = "bezier",
    animationText,
    animationIcon = "send",
    bendPoints = [],
    bidirectional = false,
}: TemplateConnection): ConnectionEdge {
    return {
        id,
        type: "connection",
        source,
        target,
        sourceHandle,
        targetHandle,
        data: createConnectionEdgeData({
            label: label.toLowerCase(),
            preset,
            line: {
                shape,
                color: null,
                width: 2,
                style: "solid",
                startMarker: bidirectional ? "arrow-closed" : "none",
                endMarker: "arrow-closed",
                bendPoints,
            },
            animation: {
                enabled: true,
                mode: animationText ? "text" : "icon",
                icon: animationIcon,
                text: animationText?.toLowerCase() ?? "data",
                speed: "normal",
                color: null,
                backgroundColor: null,
            },
        }),
    };
}

export function group(
    id: string,
    x: number,
    y: number,
    width: number,
    height: number,
    input: { title: string; color: GroupColor },
): GroupNode {
    return {
        ...createGroupNode({ position: { x, y }, width, height, fixedSize: true, ...input }),
        id,
    };
}

export function inGroup(parentId: string, node: ComponentNode): ComponentNode {
    return { ...node, parentId };
}
