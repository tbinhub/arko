import type { Connection } from "@xyflow/react";
import { nanoid } from "nanoid";
import { isComponentIconName } from "@/features/diagram/nodes/component/component-node-icons";
import { CONNECTION_EDGE_TYPE, DEFAULT_CONNECTION_EDGE_DATA } from "./connection-edge.constants";
import { connectionEdgeDataSchema } from "./connection-edge.schema";
import type { ConnectionEdge, ConnectionEdgeData } from "./connection-edge.types";

export function createConnectionEdgeData(
    input: Partial<ConnectionEdgeData> = {},
): ConnectionEdgeData {
    return normalizeConnectionEdgeData(input);
}

export function normalizeConnectionEdgeData(value: unknown): ConnectionEdgeData {
    const candidate = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
    const line = candidate.line && typeof candidate.line === "object" ? candidate.line : {};
    const animation =
        candidate.animation && typeof candidate.animation === "object" ? candidate.animation : {};
    const parsed = connectionEdgeDataSchema.safeParse({
        ...DEFAULT_CONNECTION_EDGE_DATA,
        ...candidate,
        line: { ...DEFAULT_CONNECTION_EDGE_DATA.line, ...line },
        animation: {
            ...DEFAULT_CONNECTION_EDGE_DATA.animation,
            ...animation,
            icon:
                "icon" in animation &&
                typeof animation.icon === "string" &&
                isComponentIconName(animation.icon)
                    ? animation.icon
                    : DEFAULT_CONNECTION_EDGE_DATA.animation.icon,
        },
    });

    return parsed.success ? parsed.data : structuredClone(DEFAULT_CONNECTION_EDGE_DATA);
}

export function createConnectionEdge(connection: Connection): ConnectionEdge {
    return {
        id: nanoid(),
        type: CONNECTION_EDGE_TYPE,
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle,
        targetHandle: connection.targetHandle,
        data: createConnectionEdgeData(),
    };
}

export function normalizeConnectionEdge(value: unknown): ConnectionEdge | null {
    if (!value || typeof value !== "object") return null;
    const candidate = value as Record<string, unknown>;
    if (
        typeof candidate.id !== "string" ||
        typeof candidate.source !== "string" ||
        typeof candidate.target !== "string"
    ) {
        return null;
    }

    return {
        ...(candidate as unknown as ConnectionEdge),
        type: CONNECTION_EDGE_TYPE,
        data: normalizeConnectionEdgeData(candidate.data),
    };
}
