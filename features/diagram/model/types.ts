import type { Viewport } from "@xyflow/react";
import type { ConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.types";
import type { ComponentNode } from "@/features/diagram/nodes/component/component-node.types";
import type { GroupNode } from "@/features/diagram/nodes/group/group-node.types";
import type { ShapeNode } from "@/features/diagram/nodes/shape/shape-node.types";
import type { SequenceNode } from "@/features/diagram/nodes/sequence/sequence-node.factory";

export const diagramSchemaVersion = 6 as const;

export type DiagramNode = ComponentNode | GroupNode | ShapeNode | SequenceNode;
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
