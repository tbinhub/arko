import type { Connection } from "@xyflow/react";
import type { ConnectionEdge } from "../../edges/connection/connection-edge.types";
import type { DiagramNode, DiagramDocument } from "../../model/types";
import type { ForeignKey } from "./constraints";
import {
    inferColumnRelationship,
    parseColumnHandle,
    type DbTable,
    type TableColumn,
} from "./table-model";

export function tableOf(node?: DiagramNode) {
    return node?.type === "component" ? node.data.dbTable : undefined;
}
export function canConnect(nodes: DiagramNode[], link: Connection) {
    if (link.source !== link.target) return true;
    const node = nodes.find((n) => n.id === link.source);
    if (
        node?.type !== "component" ||
        !link.sourceHandle ||
        !link.targetHandle ||
        link.sourceHandle === link.targetHandle
    )
        return false;
    if (node.data.umlClass) return true;
    const a = parseColumnHandle(link.sourceHandle),
        b = parseColumnHandle(link.targetHandle);
    return !!node.data.dbTable && !!a && !!b && a.columnId !== b.columnId;
}
export function isUniqueSet(table: DbTable, ids: string[], exact = false) {
    const match = (keys: string[]) =>
        keys.length > 0 &&
        (!exact || keys.length === ids.length) &&
        keys.every((id) => ids.includes(id));
    return (
        match(table.columns.filter((c) => c.primaryKey).map((c) => c.id)) ||
        table.columns.some((c) => c.unique && (!exact || ids.length === 1) && ids.includes(c.id)) ||
        !!table.indexes?.some(
            (index) =>
                index.kind !== "Index" &&
                !index.condition &&
                !index.parts.some((p) => p.expression) &&
                match(index.parts.map((p) => p.column)),
        )
    );
}
export function inferForeignKey(
    source: DbTable,
    target: DbTable,
    link: Pick<ConnectionEdge, "sourceHandle" | "targetHandle">,
): ForeignKey | undefined {
    const a = source.columns.find((c) => c.id === parseColumnHandle(link.sourceHandle)?.columnId);
    const b = target.columns.find((c) => c.id === parseColumnHandle(link.targetHandle)?.columnId);
    if (!a || !b) return;
    const side = inferColumnRelationship(a, b).foreignKey;
    return { owner: side ?? "source", automatic: true, pairs: [{ source: a.id, target: b.id }] };
}
export function reverseKey(key?: ForeignKey): ForeignKey | undefined {
    if (!key) return;
    return {
        ...key,
        owner: key.owner === "source" ? "target" : "source",
        pairs: key.pairs.map((p) => ({ source: p.target, target: p.source })),
    };
}
export function keyMarkers(table: DbTable, key: ForeignKey) {
    const ids = key.pairs.map((p) => p[key.owner]);
    const required = ids.every((id) =>
        table.columns.some(
            (c) => c.id === id && (c.primaryKey || c.notNull || c.generation === "identity"),
        ),
    );
    const one = required ? "crow-one" : "crow-zero-one";
    const many = isUniqueSet(table, ids) ? "crow-zero-one" : "crow-zero-many";
    return key.owner === "source"
        ? ({ startMarker: many, endMarker: one } as const)
        : ({ startMarker: one, endMarker: many } as const);
}
type Graph = Pick<DiagramDocument, "nodes" | "edges">;
export function syncRelationships(graph: Graph): Graph {
    const tables = new Map(graph.nodes.map((n) => [n.id, tableOf(n)]));
    const linked = new Map<string, Set<string>>();
    const edges = graph.edges.map((edge) => {
        const source = tables.get(edge.source),
            target = tables.get(edge.target);
        if (!source || !target) return edge;
        const key = edge.data.foreignKey ?? inferForeignKey(source, target, edge);
        if (!key) return edge;
        // Old files only stored marker shapes. Respect any explicit relationship they show.
        if (!edge.data.foreignKey) {
            const expected = keyMarkers(key.owner === "source" ? source : target, key);
            key.automatic =
                expected.startMarker === edge.data.line.startMarker &&
                expected.endMarker === edge.data.line.endMarker;
        }
        const owner = edge[key.owner],
            ids = linked.get(owner) ?? new Set<string>();
        for (const pair of key.pairs) ids.add(pair[key.owner]);
        linked.set(owner, ids);
        const line = edge.data.line;
        const markers = key.automatic
            ? keyMarkers(key.owner === "source" ? source : target, key)
            : line;
        if (
            edge.data.foreignKey &&
            markers.startMarker === line.startMarker &&
            markers.endMarker === line.endMarker
        )
            return edge;
        return { ...edge, data: { ...edge.data, foreignKey: key, line: { ...line, ...markers } } };
    });
    const nodes = graph.nodes.map((node) => {
        if (node.type !== "component" || !node.data.dbTable) return node;
        const table = node.data.dbTable;
        let changed = false;
        const columns = table.columns.map((c): TableColumn => {
            const attached = linked.get(node.id)?.has(c.id);
            if (attached && !c.foreignKey) {
                changed = true;
                return { ...c, foreignKey: true, inferredForeignKey: true };
            }
            if (!attached && c.inferredForeignKey) {
                changed = true;
                return { ...c, foreignKey: undefined, inferredForeignKey: undefined };
            }
            return c;
        });
        return changed ? { ...node, data: { ...node.data, dbTable: { ...table, columns } } } : node;
    });
    return { nodes, edges };
}
