import { describe, expect, it } from "vitest";
import { createAgentHarnessTemplateDocument } from "./agent-harness-template";

describe("agent harness template", () => {
    it("groups the harness into mirrored layers around the agent loop", () => {
        const document = createAgentHarnessTemplateDocument("template");
        const nodes = new Map(document.nodes.map((node) => [node.id, node]));
        const groups = document.nodes.filter((node) => node.type === "group");
        const components = document.nodes.filter((node) => node.type === "component");

        expect(groups).toHaveLength(8);
        expect(components).toHaveLength(20);
        expect(
            components.every((node) => node.parentId && nodes.get(node.parentId)?.type === "group"),
        ).toBe(true);
        // React Flow needs parents before their children.
        for (const node of components) {
            const parentIndex = document.nodes.findIndex((other) => other.id === node.parentId);
            expect(parentIndex).toBeLessThan(document.nodes.indexOf(node));
        }
        expect(
            document.edges.every((edge) => nodes.has(edge.source) && nodes.has(edge.target)),
        ).toBe(true);
        expect(document.edges.every((edge) => edge.data.animation.enabled)).toBe(true);
        expect(
            document.edges.every((edge) => edge.data.label === edge.data.label.toLowerCase()),
        ).toBe(true);
        expect(new Set(components.map((node) => node.width)).size).toBe(1);

        const centreOf = (id: string) => {
            const node = nodes.get(id);
            const parent = node?.parentId ? nodes.get(node.parentId) : undefined;
            return (parent?.position.x ?? 0) + (node?.position.x ?? 0) + (node?.width ?? 0) / 2;
        };
        const axis = centreOf("agent-loop");
        for (const id of ["permission-gate", "model-gateway", "tracing"]) {
            expect(centreOf(id)).toBe(axis);
        }

        const left = nodes.get("state");
        const core = nodes.get("core");
        const right = nodes.get("tools");
        expect(left?.width).toBe(right?.width);
        const leftGap = (core?.position.x ?? 0) - ((left?.position.x ?? 0) + (left?.width ?? 0));
        const rightGap = (right?.position.x ?? 0) - ((core?.position.x ?? 0) + (core?.width ?? 0));
        expect(leftGap).toBe(rightGap);
    });
});
