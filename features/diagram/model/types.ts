import type { Viewport } from "@xyflow/react";
import type { ConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.types";
import type { ComponentNode } from "@/features/diagram/nodes/component/component-node.types";

export const diagramSchemaVersion = 3 as const;

export type DiagramNode = ComponentNode;
export type DiagramEdge = ConnectionEdge;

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
