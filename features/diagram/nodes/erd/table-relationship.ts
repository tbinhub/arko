import type { Connection } from "@xyflow/react";
import type { ConnectionEdgeData } from "@/features/diagram/edges/connection/connection-edge.types";
import type { DiagramNode } from "@/features/diagram/model/types";
import { inferColumnRelationship, parseColumnHandle, type TableColumn } from "./table-model";

function findColumn(nodes: readonly DiagramNode[], nodeId: string, handle?: string | null) {
    const parsed = parseColumnHandle(handle);
    if (!parsed) return null;
    const node = nodes.find((item) => item.id === nodeId);
    if (node?.type !== "component") return null;
    const column = node.data.dbTable?.columns.find((item) => item.id === parsed.columnId);
    return column ? { node, column } : null;
}

/**
 * A connection drawn from one table column to another is a relationship, as in dbdiagram or
 * DrawSQL: it gets crow's foot ends that match the keys, a right-angled line without arrows,
 * and the referencing column is marked as a foreign key. Returns null for any other connection.
 */
export function relateColumns(
    nodes: readonly DiagramNode[],
    connection: Connection,
): { line: Partial<ConnectionEdgeData["line"]>; nodes: DiagramNode[] } | null {
    const source = findColumn(nodes, connection.source, connection.sourceHandle);
    const target = findColumn(nodes, connection.target, connection.targetHandle);
    if (!source || !target) return null;
    const relationship = inferColumnRelationship(source.column, target.column);
    const foreignKey =
        relationship.foreignKey === null ? null : { source, target }[relationship.foreignKey];
    const markForeignKey = (column: TableColumn) =>
        column.id === foreignKey?.column.id ? { ...column, foreignKey: true } : column;
    return {
        line: {
            shape: "smooth-step",
            startMarker: relationship.startMarker,
            endMarker: relationship.endMarker,
        },
        nodes:
            foreignKey && !foreignKey.column.foreignKey
                ? nodes.map((node) =>
                      node.id === foreignKey.node.id &&
                      node.type === "component" &&
                      node.data.dbTable
                          ? {
                                ...node,
                                data: {
                                    ...node.data,
                                    dbTable: {
                                        ...node.data.dbTable,
                                        columns: node.data.dbTable.columns.map(markForeignKey),
                                    },
                                },
                            }
                          : node,
                  )
                : nodes.slice(),
    };
}
