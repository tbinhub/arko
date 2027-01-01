import type { DiagramDocument, DiagramNode } from "@/features/diagram/model/types";

type Graph = Pick<DiagramDocument, "nodes" | "edges">;

export function findAddedNode(graph: Graph, knownIds: ReadonlySet<string>): DiagramNode | null {
    return graph.nodes.find((node) => !knownIds.has(node.id)) ?? null;
}

export function findConnection(graph: Graph, nodeId: string) {
    return graph.edges.find((edge) => edge.source === nodeId || edge.target === nodeId);
}

// Changing the node or setting its arrow in motion both count
// Every change makes a new data object so comparing the reference is enough
export function isCustomized(graph: Graph, nodeId: string, before: DiagramNode["data"]) {
    const node = graph.nodes.find((item) => item.id === nodeId);
    const isMoving = findConnection(graph, nodeId)?.data?.animation.enabled ?? false;
    return node !== undefined && (node.data !== before || isMoving);
}
