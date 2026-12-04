import type { Edge, Viewport } from "@xyflow/react";
import type { ComponentNode } from "@/features/diagram/nodes/component/component-node.types";

export const diagramSchemaVersion = 2 as const;

export type DiagramNode = ComponentNode;
export type DiagramEdge = Edge;

export type DiagramDocument = {
    schemaVersion: typeof diagramSchemaVersion;
    id: string;
    title: string;
    createdAt: string;
    updatedAt: string;
    viewport: Viewport;
    nodes: DiagramNode[];
    edges: DiagramEdge[];
};
