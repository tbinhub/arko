import type { ComponentColorPreset } from "@/features/diagram/nodes/component/component-node.types";
import type { ComponentIconName } from "@/features/diagram/nodes/component/component-node-icons";
import { diagramSchemaVersion, type DiagramDocument } from "@/features/diagram/model/types";
import type { DiagramTemplate } from "@/features/templates/model/types";
import { component, connection, group, inGroup } from "./template-helpers";

const title = "AWS Architecture";
const timestamp = "2026-01-01T00:00:00.000Z";

function service(
    id: string,
    name: string,
    icon: ComponentIconName,
    preset: ComponentColorPreset,
    x: number,
    y: number,
    description: string,
) {
    return component(id, x, y, {
        title: name,
        description,
        icon,
        layout: "vertical",
        appearance: { preset, shadow: true, iconBackgroundTransparent: icon.startsWith("aws:") },
    });
}

export function createAwsTemplateDocument(diagramId: string): DiagramDocument {
    // The two outer groups share a baseline. Each task is one half-row away from it.
    const zones = ["A", "B"] as const;
    const nodes = [
        group("web", 0, 128, 464, 200, { title: "Web tier", color: "violet" }),
        group("app", 620, 0, 200, 456, { title: "Amazon ECS", color: "orange" }),
        group("data", 976, 128, 464, 200, { title: "Amazon RDS · Multi-AZ", color: "blue" }),
        inGroup(
            "web",
            service(
                "clients",
                "Web clients",
                "monitor-smartphone",
                "slate",
                40,
                40,
                "Browsers accessing the application over HTTPS.",
            ),
        ),
        inGroup(
            "web",
            service(
                "alb",
                "ALB",
                "aws:elastic-load-balancing",
                "violet",
                304,
                40,
                "The Application Load Balancer terminates HTTPS and distributes requests to healthy ECS tasks.",
            ),
        ),
        ...zones.map((zone, index) =>
            inGroup(
                "app",
                service(
                    `ecs-${zone}`,
                    `Task · AZ ${zone}`,
                    "aws:ecs",
                    "orange",
                    40,
                    40 + index * 256,
                    `An application task running on AWS Fargate in a private subnet in Availability Zone ${zone}.`,
                ),
            ),
        ),
        inGroup(
            "data",
            service(
                "primary",
                "Primary",
                "aws:rds",
                "blue",
                40,
                40,
                "The active database instance in AZ A serves reads and writes through the RDS endpoint.",
            ),
        ),
        inGroup(
            "data",
            service(
                "standby",
                "Standby",
                "aws:rds",
                "blue",
                304,
                40,
                "A synchronous standby in AZ B takes over on failover.",
            ),
        ),
    ];

    const edges = [
        connection({
            id: "https",
            source: "clients",
            target: "alb",
            sourceHandle: "right",
            targetHandle: "left",
            label: "",
            animationText: "https",
            preset: "violet",
        }),
        ...zones.flatMap((zone, index) => {
            const port = index === 0 ? "start" : "end";
            const task = `ecs-${zone}`;
            return [
                connection({
                    id: `route-${zone}`,
                    source: "alb",
                    target: task,
                    sourceHandle: `right-${port}`,
                    targetHandle: "left",
                    label: "",
                    animationText: "http",
                    preset: "orange",
                }),
                connection({
                    id: `query-${zone}`,
                    source: task,
                    target: "primary",
                    sourceHandle: "right",
                    targetHandle: `left-${port}`,
                    label: "",
                    animationText: "sql",
                    preset: "blue",
                }),
            ];
        }),
        connection({
            id: "replication",
            source: "primary",
            target: "standby",
            sourceHandle: "right",
            targetHandle: "left",
            label: "",
            animationText: "sync",
            preset: "blue",
        }),
    ];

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

export const awsTemplate: DiagramTemplate = {
    id: "aws",
    title,
    category: "Cloud architecture",
    createDocument: createAwsTemplateDocument,
};
