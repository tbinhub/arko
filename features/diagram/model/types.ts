import type { Viewport } from "@xyflow/react";
import type { ConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.types";
import type { ComponentNode } from "@/features/diagram/nodes/component/component-node.types";
import type { GroupNode } from "@/features/diagram/nodes/group/group-node.types";

export const diagramSchemaVersion = 5 as const;

export type DiagramNode = ComponentNode | GroupNode;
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
