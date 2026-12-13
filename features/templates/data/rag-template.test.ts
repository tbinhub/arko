import { describe, expect, it } from "vitest";
import { createRagTemplateDocument } from "./rag-template";

describe("rag template", () => {
    it("models an ingestion pipeline and a grounded query pipeline around a vector database", () => {
        const document = createRagTemplateDocument("template");
        const nodes = new Map(document.nodes.map((node) => [node.id, node]));

        for (const nodeId of [
            "data-sources",
            "document-processor",
            "embedding-model",
            "vector-database",
            "user-app",
            "rag-orchestrator",
            "retriever",
            "language-model",
        ]) {
            expect(nodes.has(nodeId)).toBe(true);
        }
        expect(
            document.edges.every((edge) => nodes.has(edge.source) && nodes.has(edge.target)),
        ).toBe(true);
        expect(document.edges.every((edge) => edge.data.animation.enabled)).toBe(true);
        expect(
            document.edges.every((edge) => edge.data.label === edge.data.label.toLowerCase()),
        ).toBe(true);
        expect(document.edges.filter((edge) => edge.target === "vector-database")).toHaveLength(2);
        expect(document.edges.find((edge) => edge.id === "model-answer")).toMatchObject({
            source: "language-model",
            target: "user-app",
        });
        expect(new Set(document.nodes.map((node) => node.width)).size).toBe(1);
    });
});
