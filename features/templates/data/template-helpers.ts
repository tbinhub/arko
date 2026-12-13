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
    return createGroupNode({ id, position: { x, y }, width, height, fixedSize: true, ...input });
}

export function inGroup(parentId: string, node: ComponentNode): ComponentNode {
    return { ...node, parentId };
}

export type TemplateRelation = Pick<
    Connection,
    "source" | "target" | "sourceHandle" | "targetHandle"
> & {
    id: string;
    label?: string;
    startMarker: ConnectionEdgeData["line"]["startMarker"];
    endMarker: ConnectionEdgeData["line"]["endMarker"];
    style?: ConnectionEdgeData["line"]["style"];
    startMultiplicity?: ConnectionEdgeData["line"]["startMultiplicity"];
    endMultiplicity?: ConnectionEdgeData["line"]["endMultiplicity"];
    /** Straight between ends laid out level, curved otherwise; templates use no elbows. */
    shape?: Exclude<ConnectionEdgeData["line"]["shape"], "smooth-step">;
};

/**
 * A still relationship line for class and table diagrams: the ends carry the meaning (UML
 * arrowheads or crow's feet), so nothing moves along it.
 */
export function relation({
    id,
    source,
    target,
    sourceHandle,
    targetHandle,
    label = "",
    startMarker,
    endMarker,
    style = "solid",
    startMultiplicity,
    endMultiplicity,
    shape = "straight",
}: TemplateRelation): ConnectionEdge {
    return {
        id,
        type: "connection",
        source,
        target,
        sourceHandle,
        targetHandle,
        data: createConnectionEdgeData({
            label,
            preset: "slate",
            line: {
                shape,
                color: null,
                width: 2,
                style,
                startMarker,
                endMarker,
                bendPoints: [],
                ...(startMultiplicity && { startMultiplicity }),
                ...(endMultiplicity && { endMultiplicity }),
            },
        }),
    };
}

/**
 * Lays nodes out on a grid by their centres: every node in a column shares one centre line and
 * every node in a row another, so connections between neighbours run dead straight. Rows are
 * stacked `rowGap` apart from the tallest node of the row above. A null cell stays empty.
 */
export function alignGrid<T extends ComponentNode>(
    rows: readonly (readonly (T | null)[])[],
    columnCentres: readonly number[],
    top: number,
    rowGap: number,
): T[] {
    const placed: T[] = [];
    let rowTop = top;
    for (const row of rows) {
        const height = Math.max(...row.map((node) => node?.height ?? 0));
        const centre = rowTop + height / 2;
        row.forEach((node, column) => {
            if (!node) return;
            placed.push({
                ...node,
                position: {
                    x: Math.round(columnCentres[column] - (node.width ?? 0) / 2),
                    y: Math.round(centre - (node.height ?? 0) / 2),
                },
            });
        });
        rowTop += height + rowGap;
    }
    return placed;
}
