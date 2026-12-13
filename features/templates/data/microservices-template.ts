import type { ConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.types";
import type { ComponentNode } from "@/features/diagram/nodes/component/component-node.types";
import { diagramSchemaVersion, type DiagramDocument } from "@/features/diagram/model/types";
import type { DiagramTemplate } from "@/features/templates/model/types";
import { component, connection } from "./template-helpers";

export function createMicroservicesTemplateDocument(diagramId: string): DiagramDocument {
    // Template definitions are deterministic so Next.js can safely prerender their preview pages.
    // A fresh timestamp is applied when a user creates a project from this document.
    const timestamp = "2026-01-01T00:00:00.000Z";
    const nodes: ComponentNode[] = [
        component("client-apps", 40, 350, {
            title: "Client Apps",
            description:
                "Web and mobile clients access the platform through one public entry point.",
            icon: "monitor-smartphone",
            layout: "horizontal",
            appearance: { preset: "slate", shadow: true, iconSize: "lg" },
        }),
        component("api-gateway", 420, 350, {
            title: "API Gateway",
            description: "Routes requests and centralizes authentication, TLS, and rate limiting.",
            icon: "waypoints",
            layout: "horizontal",
            appearance: { preset: "blue", shadow: true, iconSize: "lg" },
        }),
        component("identity-service", 820, 20, {
            title: "Identity Service",
            description: "Owns authentication and authorization capabilities.",
            icon: "shield-check",
            layout: "vertical",
            appearance: { preset: "violet", shadow: true },
        }),
        component("catalog-service", 820, 210, {
            title: "Catalog Service",
            description: "Owns product catalog and availability data.",
            icon: "boxes",
            layout: "vertical",
            appearance: { preset: "green", shadow: true },
        }),
        component("order-service", 820, 400, {
            title: "Order Service",
            description: "Coordinates the order lifecycle.",
            icon: "box",
            layout: "vertical",
            appearance: { preset: "amber", shadow: true },
        }),
        component("payment-service", 820, 590, {
            title: "Payment Service",
            description: "Processes payments independently from order fulfillment.",
            icon: "circle-dollar",
            layout: "vertical",
            appearance: { preset: "red", shadow: true },
        }),
        component("identity-db", 1180, 20, {
            title: "Identity DB",
            description: "Private data store owned by Identity Service.",
            icon: "database",
            layout: "vertical",
            appearance: { preset: "violet", iconBackgroundTransparent: true },
        }),
        component("catalog-db", 1180, 210, {
            title: "Catalog DB",
            description: "Private data store owned by Catalog Service.",
            icon: "database",
            layout: "vertical",
            appearance: { preset: "green", iconBackgroundTransparent: true },
        }),
        component("order-db", 1180, 400, {
            title: "Order DB",
            description: "Private data store owned by Order Service.",
            icon: "database",
            layout: "vertical",
            appearance: { preset: "amber", iconBackgroundTransparent: true },
        }),
        component("payment-db", 1180, 590, {
            title: "Payment DB",
            description: "Private data store owned by Payment Service.",
            icon: "database",
            layout: "vertical",
            appearance: { preset: "red", iconBackgroundTransparent: true },
        }),
        component("event-bus", 820, 830, {
            title: "Event Bus",
            description: "Decouples producers and consumers through asynchronous domain events.",
            icon: "radio-tower",
            layout: "vertical",
            appearance: { preset: "violet", shadow: true },
        }),
        component("notification-service", 1180, 830, {
            title: "Notification Service",
            description: "Consumes events and delivers customer notifications.",
            icon: "bell-ring",
            layout: "vertical",
            appearance: { preset: "blue", shadow: true },
        }),
    ];

    const gatewayConnections = [
        ["gateway-identity", "identity-service", "violet"],
        ["gateway-catalog", "catalog-service", "green"],
        ["gateway-order", "order-service", "amber"],
        ["gateway-payment", "payment-service", "red"],
    ] as const;
    const databaseConnections = [
        ["identity-storage", "identity-service", "identity-db", "violet"],
        ["catalog-storage", "catalog-service", "catalog-db", "green"],
        ["order-storage", "order-service", "order-db", "amber"],
        ["payment-storage", "payment-service", "payment-db", "red"],
    ] as const;

    const edges: ConnectionEdge[] = [
        connection({
            id: "client-gateway",
            source: "client-apps",
            target: "api-gateway",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Public API",
            preset: "blue",
            animationText: "HTTPS",
        }),
        ...gatewayConnections.map(([id, target, preset]) =>
            connection({
                id,
                source: "api-gateway",
                target,
                sourceHandle: "right",
                targetHandle: "left",
                label: "REST",
                preset,
            }),
        ),
        ...databaseConnections.map(([id, source, target, preset]) =>
            connection({
                id,
                source,
                target,
                sourceHandle: "right",
                targetHandle: "left",
                label: "Private data",
                preset,
                animationIcon: "database",
            }),
        ),
        connection({
            id: "payment-events",
            source: "payment-service",
            target: "event-bus",
            sourceHandle: "bottom",
            targetHandle: "top",
            label: "Payment events",
            preset: "red",
            animationText: "EVENT",
        }),
        connection({
            id: "notification-events",
            source: "event-bus",
            target: "notification-service",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Subscriptions",
            preset: "violet",
            animationText: "EVENT",
        }),
    ];

    return {
        schemaVersion: diagramSchemaVersion,
        id: diagramId,
        title: "Microservices Architecture",
        createdAt: timestamp,
        updatedAt: timestamp,
        viewport: { x: 0, y: 0, zoom: 1 },
        nodes,
        edges,
    };
}

export const microservicesTemplate: DiagramTemplate = {
    id: "microservices",
    title: "Microservices Architecture",
    category: "Software architecture",
    createDocument: createMicroservicesTemplateDocument,
};
