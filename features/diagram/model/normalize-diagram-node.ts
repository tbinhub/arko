import { normalizeComponentNode } from "@/features/diagram/nodes/component/component-node.factory";
import { normalizeGroupNode } from "@/features/diagram/nodes/group/group-node.factory";
import { normalizeShapeNode } from "@/features/diagram/nodes/shape/shape-node.factory";
import { normalizeSequenceNode } from "@/features/diagram/nodes/sequence/sequence-node.factory";
import type { DiagramNode } from "./types";

export function normalizeDiagramNode(value: unknown): DiagramNode | null {
    if (!value || typeof value !== "object") return null;
    const type = (value as { type?: unknown }).type;

    if (type === "component") return normalizeComponentNode(value);
    if (type === "group") return normalizeGroupNode(value);
    if (type === "shape") return normalizeShapeNode(value);
    if (type === "sequence") return normalizeSequenceNode(value);
    return null;
}
