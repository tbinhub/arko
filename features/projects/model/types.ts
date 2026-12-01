import type { DiagramDocument } from "@/features/diagram/model/types";

export const projectSchemaVersion = 1 as const;

export type Project = {
    schemaVersion: typeof projectSchemaVersion;
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
    lastOpenedDiagramId: string | null;
};

export type DiagramRecord = DiagramDocument & {
    projectId: string;
};

export type ProjectSummary = Project & {
    diagramCount: number;
    previewDiagram: DiagramRecord | null;
};
