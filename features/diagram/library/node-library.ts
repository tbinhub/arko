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
    icon: LucideIcon;
    createData: () => ComponentNodeData;
};

export type NodeLibraryGroup = {
    id: string;
    label: string;
    items: readonly NodeLibraryItem[];
};

type NodeLibraryItemDefinition = Pick<NodeLibraryItem, "id" | "label"> & {
    icon: ComponentIconName;
};

function defineNodeLibraryItem({ id, label, icon }: NodeLibraryItemDefinition): NodeLibraryItem {
    return {
        id,
        label,
        icon: getComponentIcon(icon),
        createData: () =>
            createComponentNodeData({
                title: label,
                icon,
                layout: "vertical",
            }),
    };
}

export const nodeLibraryGroups: readonly NodeLibraryGroup[] = [
    {
        id: "service",
        label: "Service",
        items: [
            defineNodeLibraryItem({
                id: "client-app",
                label: "Client App",
                icon: "monitor-smartphone",
            }),
            defineNodeLibraryItem({
                id: "user",
                label: "User",
                icon: "user",
            }),
            defineNodeLibraryItem({
                id: "api",
                label: "API",
                icon: "braces",
            }),
            defineNodeLibraryItem({
                id: "api-gateway",
                label: "API Gateway",
                icon: "waypoints",
            }),
            defineNodeLibraryItem({
                id: "service",
                label: "Service",
                icon: "box",
            }),
            defineNodeLibraryItem({
                id: "microservice",
                label: "Microservice",
                icon: "boxes",
            }),
            defineNodeLibraryItem({
                id: "server",
                label: "Server",
                icon: "server",
            }),
            defineNodeLibraryItem({
                id: "load-balancer",
                label: "Load Balancer",
                icon: "network",
            }),
            defineNodeLibraryItem({
                id: "storage",
                label: "Storage",
                icon: "database",
            }),
            defineNodeLibraryItem({
                id: "cache",
                label: "Cache",
                icon: "memory",
            }),
            defineNodeLibraryItem({
                id: "queue",
                label: "Queue",
                icon: "list-tree",
            }),
            defineNodeLibraryItem({
                id: "event-bus",
                label: "Event Bus",
                icon: "radio-tower",
            }),
            defineNodeLibraryItem({
                id: "message-broker",
                label: "Message Broker",
                icon: "mail",
            }),
            defineNodeLibraryItem({
                id: "worker",
                label: "Worker",
                icon: "cpu",
            }),
            defineNodeLibraryItem({
                id: "function",
                label: "Function",
                icon: "code-2",
            }),
            defineNodeLibraryItem({
                id: "scheduler",
                label: "Scheduler",
                icon: "workflow",
            }),
            defineNodeLibraryItem({
                id: "object-storage",
                label: "Object Storage",
                icon: "hard-drive",
            }),
            defineNodeLibraryItem({
                id: "cdn",
                label: "CDN",
                icon: "cloud",
            }),
            defineNodeLibraryItem({
                id: "identity-provider",
                label: "Identity Provider",
                icon: "shield-check",
            }),
            defineNodeLibraryItem({
                id: "external-service",
                label: "External Service",
                icon: "globe",
            }),
            defineNodeLibraryItem({
                id: "webhook",
                label: "Webhook",
                icon: "webhook",
            }),
            defineNodeLibraryItem({
                id: "container",
                label: "Container",
                icon: "container",
            }),
            defineNodeLibraryItem({
                id: "search-engine",
                label: "Search Engine",
                icon: "search",
            }),
            defineNodeLibraryItem({
                id: "secrets-manager",
                label: "Secrets Manager",
                icon: "key",
            }),
        ],
    },
];

export function findNodeLibraryItem(id: string) {
    return nodeLibraryGroups.flatMap((group) => group.items).find((item) => item.id === id);
}
