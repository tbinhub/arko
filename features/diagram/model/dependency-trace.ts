// Follows the lines of a diagram from one node, forward to everything it reaches and backward
// to everything that reaches it, so the rest of the diagram can step back
export type DependencyTrace = {
    // Nodes the chosen node calls, directly or through others
    downstream: Set<string>;
    // Nodes that call the chosen node, directly or through others
    upstream: Set<string>;
    // Lines that carry the flow either way
    edgeIds: Set<string>;
};

type TraceEdge = { id: string; source: string; target: string };

function walk(
    startId: string,
    edges: readonly TraceEdge[],
    next: (edge: TraceEdge) => { from: string; to: string },
    reached: Set<string>,
    carrying: Set<string>,
) {
    const queue = [startId];
    for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
        for (const edge of edges) {
            const { from, to } = next(edge);
            if (from !== at) continue;
            carrying.add(edge.id);
            if (to === startId || reached.has(to)) continue;
            reached.add(to);
            queue.push(to);
        }
    }
}

export function traceDependencies(edges: readonly TraceEdge[], nodeId: string): DependencyTrace {
    const downstream = new Set<string>();
    const upstream = new Set<string>();
    const edgeIds = new Set<string>();
    walk(nodeId, edges, (edge) => ({ from: edge.source, to: edge.target }), downstream, edgeIds);
    walk(nodeId, edges, (edge) => ({ from: edge.target, to: edge.source }), upstream, edgeIds);
    return { downstream, upstream, edgeIds };
}
