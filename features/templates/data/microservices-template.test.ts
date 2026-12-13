import { describe, expect, it } from "vitest";
import { createMicroservicesTemplateDocument } from "./microservices-template";

describe("microservices template", () => {
    it("models gateway routing, private service data, and asynchronous events", () => {
        const document = createMicroservicesTemplateDocument("template");
        const nodes = new Set(document.nodes.map((node) => node.id));

        for (const nodeId of [
            "client-apps",
            "api-gateway",
            "identity-service",
            "catalog-service",
            "order-service",
            "payment-service",
            "event-bus",
        ]) {
            expect(nodes.has(nodeId)).toBe(true);
        }
        expect(
            document.edges.every((edge) => nodes.has(edge.source) && nodes.has(edge.target)),
        ).toBe(true);
        expect(document.edges.filter((edge) => edge.target.endsWith("-db"))).toHaveLength(4);
        expect(document.edges.every((edge) => edge.data.animation.enabled)).toBe(true);
        expect(
            document.edges.every((edge) => edge.data.label === edge.data.label.toLowerCase()),
        ).toBe(true);
        expect(
            document.edges.every(
                (edge) => edge.data.animation.text === edge.data.animation.text.toLowerCase(),
            ),
        ).toBe(true);

        const notification = document.nodes.find((node) => node.id === "notification-service");
        const eventBus = document.nodes.find((node) => node.id === "event-bus");
        const identityDatabase = document.nodes.find((node) => node.id === "identity-db");
        for (const node of [eventBus, notification]) {
            expect(node).toMatchObject({
                width: identityDatabase?.width,
                height: identityDatabase?.height,
                data: { layout: "vertical" },
            });
        }
    });
});
