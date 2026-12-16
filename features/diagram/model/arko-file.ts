import type { Viewport } from "@xyflow/react";
import { normalizeConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.factory";
import { ARKO_SPEC_FORMAT, buildDiagramFromSpec } from "./arko-spec";
import { normalizeDiagramNode } from "./normalize-diagram-node";
import type { DiagramDocument, DiagramEdge, DiagramNode } from "./types";

export const ARKO_FILE_FORMAT = "arko-diagram";
export const ARKO_FILE_VERSION = 2;
export const ARKO_FILE_EXTENSION = ".arko";
export const ARKO_FILE_MAX_BYTES = 10 * 1024 * 1024;

export type ArkoFileContent = {
    title: string;
    viewport: Viewport;
    nodes: DiagramNode[];
    edges: DiagramEdge[];
};

export function serializeArkoFile(document: DiagramDocument): string {
    return JSON.stringify(
        {
            format: ARKO_FILE_FORMAT,
            version: ARKO_FILE_VERSION,
            exportedAt: new Date().toISOString(),
            diagram: {
                title: document.title,
                viewport: document.viewport,
                nodes: document.nodes,
                edges: document.edges,
            },
        },
        null,
        2,
    );
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback: number) {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** Validates and normalizes the text of a .arko file; throws an Error with a user-facing message. */
export function parseArkoFile(text: string): ArkoFileContent {
    let value: unknown;
    try {
        value = JSON.parse(text);
    } catch {
        throw new Error("This file is not a valid Arko file.");
    }

    // The short format written by agents is built into a full diagram
    if (isRecord(value) && value.format === ARKO_SPEC_FORMAT) return buildDiagramFromSpec(value);

    if (!isRecord(value) || value.format !== ARKO_FILE_FORMAT || !isRecord(value.diagram)) {
        throw new Error("This file is not a valid Arko file.");
    }
    if (typeof value.version !== "number" || value.version > ARKO_FILE_VERSION) {
        throw new Error("This file was created by a newer version of Arko.");
    }

    const { diagram } = value;
    if (!Array.isArray(diagram.nodes) || !Array.isArray(diagram.edges)) {
        throw new Error("This file does not contain a diagram.");
    }

    const nodes: DiagramNode[] = [];
    const nodeIds = new Set<string>();
    for (const raw of diagram.nodes) {
        const node = normalizeDiagramNode(raw);
        if (node && !nodeIds.has(node.id)) {
            nodeIds.add(node.id);
            nodes.push(node);
        }
    }
    // A child whose parent is missing would render at a wrong place; drop the dangling link.
    const safeNodes = nodes.map((node) =>
        node.parentId && !nodeIds.has(node.parentId)
            ? { ...node, parentId: undefined, extent: undefined }
            : node,
    );
    const edges = diagram.edges
        .map(normalizeConnectionEdge)
        .filter((edge): edge is DiagramEdge => edge !== null)
        .filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target));

    const viewport = isRecord(diagram.viewport) ? diagram.viewport : {};
    return {
        title:
            typeof diagram.title === "string" && diagram.title.trim()
                ? diagram.title.trim().slice(0, 80)
                : "Imported diagram",
        viewport: {
            x: finiteNumber(viewport.x, 0),
            y: finiteNumber(viewport.y, 0),
            zoom: Math.min(2, Math.max(0.2, finiteNumber(viewport.zoom, 1))),
        },
        nodes: safeNodes as DiagramNode[],
        edges,
    };
}
