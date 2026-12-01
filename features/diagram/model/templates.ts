import type { DiagramDocument } from "./types";
import { diagramSchemaVersion } from "./types";

export function createDiagramDocument(id: string): DiagramDocument {
    const timestamp = new Date().toISOString();

    return {
        schemaVersion: diagramSchemaVersion,
        id,
        title: "Software Workflow",
        createdAt: timestamp,
        updatedAt: timestamp,
        viewport: { x: 0, y: 0, zoom: 1 },
        nodes: [],
        edges: [],
    };
}
