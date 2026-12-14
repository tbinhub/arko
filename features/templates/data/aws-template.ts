import type {
    ConnectionColorPreset,
    ConnectionShape,
} from "@/features/diagram/edges/connection/connection-edge.types";
import type { ComponentColorPreset } from "@/features/diagram/nodes/component/component-node.types";
import type { ComponentIconName } from "@/features/diagram/nodes/component/component-node-icons";
import type { GroupColor } from "@/features/diagram/nodes/group/group-node.colors";
import { diagramSchemaVersion, type DiagramDocument } from "@/features/diagram/model/types";
import type { DiagramTemplate } from "@/features/templates/model/types";
import { component, connection, group } from "./template-helpers";

const title = "AWS";
const timestamp = "2026-01-01T00:00:00.000Z";

// A web application on AWS, mirrored about its middle row. Requests run along that row from the
// users through CloudFront and the load balancer; what each step leans on sits straight above
// and below it. Past the load balancer the app splits across two Availability Zones, one band
// above the middle row and one below, each with its ECS service and Aurora instance, and the
// shared ElastiCache cluster sits between them. Nodes are centred on a grid.
const COLUMN = 250;
const ROW = 210;

type Service = {
    id: string;
    name: string;
    icon: ComponentIconName;
    preset: ComponentColorPreset;
    column: number;
    row: -1 | 0 | 1;
    description: string;
};

const services: Service[] = [
    {
        id: "users",
        name: "Users",
        icon: "users",
        preset: "slate",
        column: 0,
        row: 0,
        description: "Visitors on the web and mobile apps.",
    },
    {
        id: "route53",
        name: "Route 53",
        icon: "aws:route-53",
        preset: "violet",
        column: 0,
        row: -1,
        description: "Resolves the app's domain to the CloudFront distribution.",
    },
    {
        id: "cognito",
        name: "Cognito",
        icon: "aws:cognito",
        preset: "red",
        column: 0,
        row: 1,
        description: "Signs users in and issues the tokens the API checks.",
    },
    {
        id: "cloudfront",
        name: "CloudFront",
        icon: "aws:cloudfront",
        preset: "violet",
        column: 1,
        row: 0,
        description: "The CDN in front of everything: caches static files and forwards API calls.",
    },
    {
        id: "waf",
        name: "AWS WAF",
        icon: "aws:waf",
        preset: "red",
        column: 1,
        row: -1,
        description: "Web ACL rules that block common exploits and bots at the edge.",
    },
    {
        id: "s3",
        name: "S3 assets",
        icon: "aws:s3",
        preset: "green",
        column: 1,
        row: 1,
        description: "The single-page app and media, served through CloudFront.",
    },
    {
        id: "alb",
        name: "ALB",
        icon: "aws:elastic-load-balancing",
        preset: "violet",
        column: 2,
        row: 0,
        description:
            "The Application Load Balancer spreads requests over healthy tasks in both zones.",
    },
    {
        id: "acm",
        name: "Certificates",
        icon: "aws:certificate-manager",
        preset: "red",
        column: 2,
        row: -1,
        description: "ACM issues and renews the TLS certificate the load balancer serves.",
    },
    {
        id: "cloudwatch",
        name: "CloudWatch",
        icon: "aws:cloudwatch",
        preset: "pink",
        column: 2,
        row: 1,
        description: "Access logs, metrics and alarms for the load balancer and the tasks.",
    },
    {
        id: "ecs-a",
        name: "ECS · AZ a",
        icon: "aws:ecs",
        preset: "orange",
        column: 3,
        row: -1,
        description: "Fargate tasks of the API in a private subnet of Availability Zone a.",
    },
    {
        id: "ecs-b",
        name: "ECS · AZ b",
        icon: "aws:ecs",
        preset: "orange",
        column: 3,
        row: 1,
        description: "Fargate tasks of the API in a private subnet of Availability Zone b.",
    },
    {
        id: "cache",
        name: "ElastiCache",
        icon: "aws:elasticache",
        preset: "blue",
        column: 4,
        row: 0,
        description: "A Redis cluster across both zones for sessions and hot reads.",
    },
    {
        id: "writer",
        name: "Aurora writer",
        icon: "aws:aurora",
        preset: "blue",
        column: 5,
        row: -1,
        description: "The primary Aurora instance in AZ a takes every write.",
    },
    {
        id: "reader",
        name: "Aurora reader",
        icon: "aws:aurora",
        preset: "blue",
        column: 5,
        row: 1,
        description: "A replica in AZ b serves reads and takes over if the writer fails.",
    },
];

/** Bands that hold a part of the grid: a first and last column and the rows between. */
const zones: {
    id: string;
    title: string;
    color: GroupColor;
    columns: [number, number];
    rows: [number, number];
}[] = [
    { id: "edge", title: "Edge", color: "violet", columns: [1, 1], rows: [-1, 1] },
    { id: "az-a", title: "Availability Zone a", color: "orange", columns: [3, 5], rows: [-1, -1] },
    { id: "az-b", title: "Availability Zone b", color: "orange", columns: [3, 5], rows: [1, 1] },
];
const ZONE_PADDING = { x: 90, y: 80 };

type Link = [
    source: string,
    sourceHandle: string,
    target: string,
    targetHandle: string,
    text: string,
    preset: ConnectionColorPreset,
    shape?: ConnectionShape,
];

const links: Link[] = [
    ["users", "right", "cloudfront", "left", "https", "violet"],
    ["users", "top", "route53", "bottom", "dns", "violet"],
    ["users", "bottom", "cognito", "top", "sign in", "red"],
    ["cloudfront", "top", "waf", "bottom", "filter", "red"],
    ["cloudfront", "bottom", "s3", "top", "assets", "green"],
    ["cloudfront", "right", "alb", "left", "api", "violet"],
    ["alb", "top", "acm", "bottom", "tls", "red"],
    ["alb", "bottom", "cloudwatch", "top", "logs", "pink"],
    ["alb", "right-start", "ecs-a", "left", "http", "orange", "bezier"],
    ["alb", "right-end", "ecs-b", "left", "http", "orange", "bezier"],
    ["ecs-a", "right-end", "cache", "top", "redis", "blue", "bezier"],
    ["ecs-b", "right-start", "cache", "bottom", "redis", "blue", "bezier"],
    ["ecs-a", "right", "writer", "left", "write", "blue"],
    ["ecs-b", "right", "reader", "left", "read", "blue"],
    ["writer", "bottom", "reader", "top", "replicate", "blue"],
];

export function createAwsTemplateDocument(diagramId: string): DiagramDocument {
    const groups = zones.map((zone) => {
        const x = zone.columns[0] * COLUMN - ZONE_PADDING.x;
        const y = zone.rows[0] * ROW - ZONE_PADDING.y;
        const width = (zone.columns[1] - zone.columns[0]) * COLUMN + 2 * ZONE_PADDING.x;
        const height = (zone.rows[1] - zone.rows[0]) * ROW + 2 * ZONE_PADDING.y;
        return group(zone.id, x, y, width, height, { title: zone.title, color: zone.color });
    });
    const zoneOf = (service: Service) =>
        groups.find((_, index) => {
            const { columns, rows } = zones[index];
            return (
                service.column >= columns[0] &&
                service.column <= columns[1] &&
                service.row >= rows[0] &&
                service.row <= rows[1]
            );
        });

    const components = services.map((service) => {
        const node = component(service.id, 0, 0, {
            title: service.name,
            description: service.description,
            icon: service.icon,
            layout: "vertical",
            appearance: {
                preset: service.preset,
                shadow: true,
                iconBackgroundTransparent: service.icon.startsWith("aws:"),
            },
        });
        const x = service.column * COLUMN - Math.round((node.width ?? 0) / 2);
        const y = service.row * ROW - Math.round((node.height ?? 0) / 2);
        // A node inside a zone is placed relative to it.
        const parent = zoneOf(service);
        return parent
            ? {
                  ...node,
                  parentId: parent.id,
                  position: { x: x - parent.position.x, y: y - parent.position.y },
              }
            : { ...node, position: { x, y } };
    });

    const edges = links.map(
        ([source, sourceHandle, target, targetHandle, text, preset, shape = "straight"]) =>
            connection({
                id: `${source}-${target}`,
                source,
                target,
                sourceHandle,
                targetHandle,
                label: "",
                animationText: text,
                preset,
                shape,
            }),
    );

    return {
        schemaVersion: diagramSchemaVersion,
        id: diagramId,
        title,
        createdAt: timestamp,
        updatedAt: timestamp,
        viewport: { x: 0, y: 0, zoom: 1 },
        // Groups come before the nodes they hold.
        nodes: [...groups, ...components],
        edges,
    };
}

export const awsTemplate: DiagramTemplate = {
    id: "aws",
    title,
    category: "Cloud architecture",
    createDocument: createAwsTemplateDocument,
};
