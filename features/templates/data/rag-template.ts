import type { ConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.types";
import type { ComponentNode } from "@/features/diagram/nodes/component/component-node.types";
import { diagramSchemaVersion, type DiagramDocument } from "@/features/diagram/model/types";
import type { DiagramTemplate } from "@/features/templates/model/types";
import { component, connection } from "./template-helpers";

export function createRagTemplateDocument(diagramId: string): DiagramDocument {
    // Template definitions are deterministic so Next.js can safely prerender their preview pages.
    // A fresh timestamp is applied when a user creates a project from this document.
    const timestamp = "2026-01-01T00:00:00.000Z";

    // Four columns 360px apart. The ingestion pipeline runs along the top row and the query
    // pipeline along the bottom row. The embedding model, vector database, and retriever share
    // one column so the shared store sits directly between both pipelines.
    const nodes: ComponentNode[] = [
        component("data-sources", 40, 40, {
            title: "Data Sources",
            description: "Documents, wikis, tickets, and databases that hold your knowledge.",
            icon: "hard-drive",
            layout: "vertical",
            appearance: { preset: "green", shadow: true },
        }),
        component("document-processor", 400, 40, {
            title: "Document Processor",
            description: "Cleans documents and splits them into overlapping chunks.",
            icon: "layers",
            layout: "vertical",
            appearance: { preset: "green", shadow: true },
        }),
        component("embedding-model", 760, 40, {
            title: "Embedding Model",
            description: "Turns chunks and questions into vectors that capture meaning.",
            icon: "tabler:embedding-model",
            layout: "vertical",
            appearance: { preset: "violet", shadow: true },
        }),
        component("vector-database", 760, 240, {
            title: "Vector Database",
            description: "Stores chunk embeddings and answers similarity searches.",
            icon: "tabler:vector-database",
            layout: "vertical",
            appearance: { preset: "violet", shadow: true },
        }),
        component("user-app", 40, 440, {
            title: "User App",
            description: "Chat or search interface where people ask questions.",
            icon: "monitor-smartphone",
            layout: "vertical",
            appearance: { preset: "slate", shadow: true },
        }),
        component("rag-orchestrator", 400, 440, {
            title: "RAG Orchestrator",
            description: "Coordinates retrieval, prompt building, and generation.",
            icon: "tabler:rag-pipeline",
            layout: "vertical",
            appearance: { preset: "blue", shadow: true },
        }),
        component("retriever", 760, 440, {
            title: "Retriever",
            description: "Finds and ranks the chunks most relevant to the question.",
            icon: "search",
            layout: "vertical",
            appearance: { preset: "blue", shadow: true },
        }),
        component("language-model", 1120, 440, {
            title: "Language Model",
            description: "Writes an answer grounded in the retrieved context.",
            icon: "tabler:language-model",
            layout: "vertical",
            appearance: { preset: "amber", shadow: true },
        }),
    ];

    const edges: ConnectionEdge[] = [
        connection({
            id: "sources-processor",
            source: "data-sources",
            target: "document-processor",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Raw documents",
            preset: "green",
            animationIcon: "hard-drive",
        }),
        connection({
            id: "processor-embedding",
            source: "document-processor",
            target: "embedding-model",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Chunks",
            preset: "green",
            animationText: "TEXT",
        }),
        connection({
            id: "embedding-vectors",
            source: "embedding-model",
            target: "vector-database",
            sourceHandle: "bottom",
            targetHandle: "top",
            label: "Vectors",
            preset: "violet",
            animationText: "VECTOR",
        }),
        connection({
            id: "user-orchestrator",
            source: "user-app",
            target: "rag-orchestrator",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Question",
            preset: "blue",
            animationText: "ASK",
        }),
        connection({
            id: "orchestrator-retriever",
            source: "rag-orchestrator",
            target: "retriever",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Search query",
            preset: "blue",
            animationText: "QUERY",
        }),
        connection({
            id: "retriever-vectors",
            source: "retriever",
            target: "vector-database",
            sourceHandle: "top",
            targetHandle: "bottom",
            label: "Similarity search",
            preset: "violet",
            animationText: "KNN",
        }),
        connection({
            id: "retriever-model",
            source: "retriever",
            target: "language-model",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Top-k context",
            preset: "amber",
            animationText: "CONTEXT",
        }),
        connection({
            id: "model-answer",
            source: "language-model",
            target: "user-app",
            sourceHandle: "bottom",
            targetHandle: "bottom",
            label: "Grounded answer",
            shape: "smooth-step",
            bendPoints: [
                { x: 1180, y: 630 },
                { x: 100, y: 630 },
            ],
            preset: "amber",
            animationText: "ANSWER",
        }),
    ];

    return {
        schemaVersion: diagramSchemaVersion,
        id: diagramId,
        title: "RAG Architecture",
        createdAt: timestamp,
        updatedAt: timestamp,
        viewport: { x: 0, y: 0, zoom: 1 },
        nodes,
        edges,
    };
}

export const ragTemplate: DiagramTemplate = {
    id: "rag",
    title: "RAG Architecture",
    category: "AI architecture",
    createDocument: createRagTemplateDocument,
};
