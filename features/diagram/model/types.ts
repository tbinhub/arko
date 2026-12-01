import type { Edge, Node, Viewport } from "@xyflow/react";

export const diagramSchemaVersion = 1 as const;

export type DiagramNode = Node;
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
