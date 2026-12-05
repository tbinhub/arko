import type { DiagramSelectionSnapshot } from "@/features/diagram/store/diagram-store";

export const ARKO_DIAGRAM_CLIPBOARD_TYPE = "application/x-arko-diagram-selection";

type DiagramClipboardEnvelope = {
    kind: "arko-diagram-selection";
    version: 1;
    selection: DiagramSelectionSnapshot;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isDiagramSelectionSnapshot(value: unknown): value is DiagramSelectionSnapshot {
    if (!isRecord(value) || !Array.isArray(value.nodes) || !Array.isArray(value.edges)) {
        return false;
    }

    const validNodes = value.nodes.every(
        (node) =>
            isRecord(node) &&
            typeof node.id === "string" &&
            node.type === "component" &&
            isRecord(node.position) &&
            typeof node.position.x === "number" &&
            typeof node.position.y === "number" &&
            isRecord(node.data),
    );
    const validEdges = value.edges.every(
        (edge) =>
            isRecord(edge) &&
            typeof edge.id === "string" &&
            typeof edge.source === "string" &&
            typeof edge.target === "string",
    );

    return validNodes && validEdges;
}

export function serializeDiagramSelection(selection: DiagramSelectionSnapshot): string {
    const envelope: DiagramClipboardEnvelope = {
        kind: "arko-diagram-selection",
        version: 1,
        selection,
    };
    return JSON.stringify(envelope);
}

export function parseDiagramSelection(value: string): DiagramSelectionSnapshot | null {
    try {
        const envelope: unknown = JSON.parse(value);
        if (
            !isRecord(envelope) ||
            envelope.kind !== "arko-diagram-selection" ||
            envelope.version !== 1 ||
            !isDiagramSelectionSnapshot(envelope.selection)
        ) {
            return null;
        }
        return structuredClone(envelope.selection);
    } catch {
        return null;
    }
}
