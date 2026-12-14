import type { ConnectionColorPreset } from "@/features/diagram/edges/connection/connection-edge.types";
import type { ComponentColorPreset } from "@/features/diagram/nodes/component/component-node.types";
import type { ComponentIconName } from "@/features/diagram/nodes/component/component-node-icons";
import { diagramSchemaVersion, type DiagramDocument } from "@/features/diagram/model/types";
import type { DiagramTemplate } from "@/features/templates/model/types";
import { component, connection } from "./template-helpers";

const title = "Google Cloud";
const timestamp = "2026-01-01T00:00:00.000Z";

// Web hosting on Google Cloud, read left to right along one request path. Services that a step
// leans on sit straight above it, and the second backend of the load balancer straight below.
// Every node is centred on its column and its row, so every line is straight.
const COLUMN = 240;
const ROW = 220;
const rows = { above: 0, path: 1, below: 2 } as const;

type Service = {
    id: string;
    name: string;
    icon: ComponentIconName;
    preset: ComponentColorPreset;
    column: number;
    row: keyof typeof rows;
    description: string;
};

const services: Service[] = [
    {
        id: "website",
        name: "Website",
        icon: "users",
        preset: "slate",
        column: 0,
        row: "path",
        description: "People visiting the site from a browser or a phone.",
    },
    {
        id: "dns",
        name: "Cloud DNS",
        icon: "gcp:cloud-dns",
        preset: "blue",
        column: 0,
        row: "above",
        description: "Resolves the domain to the global anycast IP of the load balancer.",
    },
    {
        id: "cdn",
        name: "Cloud CDN",
        icon: "gcp:cloud-cdn",
        preset: "blue",
        column: 1,
        row: "path",
        description: "Serves cached pages and assets from Google's edge, close to each visitor.",
    },
    {
        id: "global-lb",
        name: "Global LB",
        icon: "gcp:cloud-load-balancing",
        preset: "blue",
        column: 2,
        row: "path",
        description:
            "The external HTTPS load balancer sends each request to the nearest healthy backend.",
    },
    {
        id: "armor",
        name: "Cloud Armor",
        icon: "gcp:cloud-armor",
        preset: "red",
        column: 2,
        row: "above",
        description: "WAF and DDoS rules checked at the edge before traffic reaches a backend.",
    },
    {
        id: "on-prem",
        name: "On-prem backend",
        icon: "server",
        preset: "slate",
        column: 2,
        row: "below",
        description:
            "An on-premises or other cloud backend reached through a hybrid network endpoint group.",
    },
    {
        id: "web",
        name: "Web server",
        icon: "gcp:compute-engine",
        preset: "green",
        column: 3,
        row: "path",
        description: "A Compute Engine managed instance group, autoscaled across zones.",
    },
    {
        id: "storage",
        name: "Static files",
        icon: "gcp:cloud-storage",
        preset: "amber",
        column: 3,
        row: "above",
        description: "Images, scripts and styles kept in a Cloud Storage bucket.",
    },
    {
        id: "internal-lb",
        name: "Internal LB",
        icon: "gcp:cloud-load-balancing",
        preset: "blue",
        column: 4,
        row: "path",
        description:
            "A private load balancer in front of the app tier, never exposed to the internet.",
    },
    {
        id: "app",
        name: "App server",
        icon: "gcp:compute-engine",
        preset: "green",
        column: 5,
        row: "path",
        description:
            "The business logic on a second managed instance group, autoscaled across zones.",
    },
    {
        id: "firestore",
        name: "Firestore",
        icon: "gcp:firestore",
        preset: "amber",
        column: 5,
        row: "above",
        description: "User profiles, activities and the catalog as documents.",
    },
    {
        id: "sql",
        name: "Cloud SQL",
        icon: "gcp:cloud-sql",
        preset: "amber",
        column: 6,
        row: "path",
        description: "The relational database for orders and payments, with high availability.",
    },
];

/** A line between two services, coloured like the one it reaches. */
const links: [string, string, string, ConnectionColorPreset][] = [
    ["website", "cdn", "https", "blue"],
    ["cdn", "global-lb", "miss", "blue"],
    ["global-lb", "web", "http", "green"],
    ["web", "internal-lb", "rpc", "blue"],
    ["internal-lb", "app", "rpc", "green"],
    ["app", "sql", "sql", "amber"],
    ["website", "dns", "lookup", "blue"],
    ["global-lb", "armor", "policy", "red"],
    ["web", "storage", "assets", "amber"],
    ["app", "firestore", "docs", "amber"],
    ["global-lb", "on-prem", "hybrid", "slate"],
];

export function createGcpTemplateDocument(diagramId: string): DiagramDocument {
    const nodes = services.map((service) => {
        const node = component(service.id, 0, 0, {
            title: service.name,
            description: service.description,
            icon: service.icon,
            layout: "vertical",
            appearance: {
                preset: service.preset,
                shadow: true,
                iconBackgroundTransparent: service.icon.startsWith("gcp:"),
            },
        });
        return {
            ...node,
            position: {
                x: service.column * COLUMN - Math.round((node.width ?? 0) / 2),
                y: rows[service.row] * ROW - Math.round((node.height ?? 0) / 2),
            },
        };
    });
    const row = new Map(services.map((service) => [service.id, rows[service.row]]));

    const edges = links.map(([source, target, text, preset]) => {
        const step = row.get(target)! - row.get(source)!;
        const [sourceHandle, targetHandle] =
            step < 0 ? ["top", "bottom"] : step > 0 ? ["bottom", "top"] : ["right", "left"];
        return connection({
            id: `${source}-${target}`,
            source,
            target,
            sourceHandle,
            targetHandle,
            label: "",
            animationText: text,
            preset,
        });
    });

    return {
        schemaVersion: diagramSchemaVersion,
        id: diagramId,
        title,
        createdAt: timestamp,
        updatedAt: timestamp,
        viewport: { x: 0, y: 0, zoom: 1 },
        nodes,
        edges,
    };
}

export const gcpTemplate: DiagramTemplate = {
    id: "gcp",
    title,
    category: "Cloud architecture",
    createDocument: createGcpTemplateDocument,
};
