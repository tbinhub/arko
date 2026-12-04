import type { LucideIcon } from "lucide-react";
import { createComponentNodeData } from "@/features/diagram/nodes/component/component-node.factory";
import {
    getComponentIcon,
    type ComponentIconName,
} from "@/features/diagram/nodes/component/component-node-icons";
import type { ComponentNodeData } from "@/features/diagram/nodes/component/component-node.types";

export const ARKO_NODE_DRAG_TYPE = "application/x-arko-node";

export type NodeLibraryItem = {
    id: string;
    label: string;
    description: string;
    icon: LucideIcon;
    createData: () => ComponentNodeData;
};

export type NodeLibraryGroup = {
    id: string;
    label: string;
    items: readonly NodeLibraryItem[];
};

type NodeLibraryItemDefinition = Pick<NodeLibraryItem, "id" | "label" | "description"> & {
    icon: ComponentIconName;
};

function defineNodeLibraryItem({
    id,
    label,
    description,
    icon,
}: NodeLibraryItemDefinition): NodeLibraryItem {
    return {
        id,
        label,
        description,
        icon: getComponentIcon(icon),
        createData: () =>
            createComponentNodeData({
                title: label,
                description,
                icon,
                layout: "vertical",
            }),
    };
}

export const nodeLibraryGroups: readonly NodeLibraryGroup[] = [
    {
        id: "systems",
        label: "Systems",
        items: [
            defineNodeLibraryItem({
                id: "system-component",
                label: "System Component",
                description: "General component",
                icon: "box",
            }),
        ],
    },
    {
        id: "common",
        label: "Common",
        items: [
            defineNodeLibraryItem({
                id: "client-app",
                label: "Client App",
                description: "Web, mobile, or desktop client",
                icon: "monitor-smartphone",
            }),
            defineNodeLibraryItem({
                id: "user",
                label: "User",
                description: "Human actor interacting with the system",
                icon: "user",
            }),
            defineNodeLibraryItem({
                id: "api",
                label: "API",
                description: "HTTP, GraphQL, or RPC interface",
                icon: "braces",
            }),
            defineNodeLibraryItem({
                id: "api-gateway",
                label: "API Gateway",
                description: "Routes and secures API traffic",
                icon: "waypoints",
            }),
            defineNodeLibraryItem({
                id: "service",
                label: "Service",
                description: "Application or domain service",
                icon: "box",
            }),
            defineNodeLibraryItem({
                id: "microservice",
                label: "Microservice",
                description: "Independently deployable service",
                icon: "boxes",
            }),
            defineNodeLibraryItem({
                id: "server",
                label: "Server",
                description: "Compute or application server",
                icon: "server",
            }),
            defineNodeLibraryItem({
                id: "load-balancer",
                label: "Load Balancer",
                description: "Distributes traffic across services",
                icon: "network",
            }),
            defineNodeLibraryItem({
                id: "database",
                label: "Database",
                description: "Persistent structured data store",
                icon: "database",
            }),
            defineNodeLibraryItem({
                id: "cache",
                label: "Cache",
                description: "Low-latency temporary data store",
                icon: "memory",
            }),
            defineNodeLibraryItem({
                id: "queue",
                label: "Queue",
                description: "Asynchronous work queue",
                icon: "list-tree",
            }),
            defineNodeLibraryItem({
                id: "event-bus",
                label: "Event Bus",
                description: "Distributes events between services",
                icon: "radio-tower",
            }),
            defineNodeLibraryItem({
                id: "message-broker",
                label: "Message Broker",
                description: "Routes messages between producers and consumers",
                icon: "mail",
            }),
            defineNodeLibraryItem({
                id: "worker",
                label: "Worker",
                description: "Runs asynchronous background jobs",
                icon: "cpu",
            }),
            defineNodeLibraryItem({
                id: "function",
                label: "Function",
                description: "Serverless or application function",
                icon: "code-2",
            }),
            defineNodeLibraryItem({
                id: "scheduler",
                label: "Scheduler",
                description: "Runs tasks on a schedule",
                icon: "workflow",
            }),
            defineNodeLibraryItem({
                id: "object-storage",
                label: "Object Storage",
                description: "Stores files and binary objects",
                icon: "hard-drive",
            }),
            defineNodeLibraryItem({
                id: "cdn",
                label: "CDN",
                description: "Delivers cached content globally",
                icon: "cloud",
            }),
            defineNodeLibraryItem({
                id: "identity-provider",
                label: "Identity Provider",
                description: "Authentication and identity service",
                icon: "shield-check",
            }),
            defineNodeLibraryItem({
                id: "external-service",
                label: "External Service",
                description: "Third-party system dependency",
                icon: "globe",
            }),
            defineNodeLibraryItem({
                id: "webhook",
                label: "Webhook",
                description: "Event-driven HTTP callback",
                icon: "webhook",
            }),
        ],
    },
];

export function findNodeLibraryItem(id: string) {
    return nodeLibraryGroups.flatMap((group) => group.items).find((item) => item.id === id);
}
