import { describe, expect, it } from "vitest";
import { findNodeLibraryItem } from "@/features/diagram/library/node-library";
import {
    createConnectionEdge,
    normalizeConnectionEdgeData,
} from "@/features/diagram/edges/connection/connection-edge.factory";
import {
    createComponentNode,
    createComponentNodeData,
    normalizeComponentNode,
} from "../component/component-node.factory";
import { getUpdatedComponentHeight } from "../component/component-node-sizing";
import { autoLayoutDiagram } from "@/features/diagram/model/auto-layout";
import { createDiagramDocument } from "@/features/diagram/model/templates";
import { createDiagramStore } from "@/features/diagram/store/diagram-store";
import {
    columnHandleId,
    columnTags,
    dbTableSchema,
    formatColumnInput,
    inferColumnRelationship,
    parseColumnHandle,
    parseColumnInput,
    tableHeight,
    tableWidth,
    type DbTable,
} from "./table-model";

const table: DbTable = {
    columns: [
        { id: "c-id", name: "id", type: "uuid", primaryKey: true, notNull: true, unique: true },
        { id: "c-email", name: "email", type: "varchar(255)", notNull: true, unique: true },
        { id: "c-team", name: "team_id", type: "uuid", foreignKey: true },
    ],
};

describe("database table", () => {
    it("sizes the table around its columns and shrinks to its header when collapsed", () => {
        expect(tableHeight({ columns: [] })).toBe(95);
        expect(tableHeight(table)).toBe(95 + 3 * 28);
        expect(tableHeight({ ...table, collapsedFromHeight: 179 })).toBe(54);
    });

    it("widens for long columns up to a limit, ignoring hidden ones", () => {
        expect(tableWidth({ columns: [] }, "users")).toBe(240);
        const long: DbTable = { columns: [{ id: "c-long", name: "a".repeat(80), type: "text" }] };
        expect(tableWidth(long)).toBe(640);
        expect(tableWidth({ ...long, collapsedFromHeight: 123 })).toBe(240);
    });

    it("tags not null and unique columns, but not a primary key that already implies both", () => {
        expect(columnTags(table.columns[0])).toEqual([]);
        expect(columnTags(table.columns[1])).toEqual(["NN", "UQ"]);
        expect(columnTags(table.columns[2])).toEqual([]);
    });

    it("accepts a hand-typed type and rejects a column without a name", () => {
        expect(
            dbTableSchema.safeParse({ columns: [{ name: "geo", type: "geography(Point)" }] })
                .success,
        ).toBe(true);
        expect(dbTableSchema.safeParse({ columns: [{ name: " ", type: "text" }] }).success).toBe(
            false,
        );
    });

    it("keeps a table through a save and reload and grows a node too small for it", () => {
        const node = createComponentNode({ x: 0, y: 0 }, { title: "users", dbTable: table });
        const restored = normalizeComponentNode(
            JSON.parse(JSON.stringify({ ...node, height: 40 })),
        );

        expect(restored?.data.dbTable).toEqual(table);
        expect(restored?.height).toBe(tableHeight(table));
    });

    it("restores the expanded height when a collapsed table opens again", () => {
        const data = createComponentNodeData({ title: "users", dbTable: table });
        const node = { ...createComponentNode({ x: 0, y: 0 }, data), height: 320 };
        const collapsed = { ...data, dbTable: { ...table, collapsedFromHeight: 320 } };

        expect(getUpdatedComponentHeight(node, collapsed)).toBe(54);
        expect(getUpdatedComponentHeight({ ...node, height: 54, data: collapsed }, data)).toBe(320);
    });

    it("adds a table with a primary key from the Advance library", () => {
        const data = findNodeLibraryItem("db-table")!.createData();
        expect(data.dbTable?.columns[0]).toMatchObject({ name: "id", primaryKey: true });
    });

    it("keeps crow's foot markers on a connection", () => {
        const edge = createConnectionEdge({
            source: "a",
            target: "b",
            sourceHandle: "right",
            targetHandle: "left",
        });
        const data = normalizeConnectionEdgeData({
            ...edge.data,
            line: { ...edge.data.line, startMarker: "crow-one", endMarker: "crow-zero-many" },
        });
        expect(data.line.startMarker).toBe("crow-one");
        expect(data.line.endMarker).toBe("crow-zero-many");
    });

    it("names a connection point after its column and side", () => {
        expect(columnHandleId("c-id", "right")).toBe("column:c-id:right");
        expect(parseColumnHandle("column:c-id:right")).toEqual({ columnId: "c-id", side: "right" });
        expect(parseColumnHandle("right")).toBeNull();
        expect(parseColumnHandle(null)).toBeNull();
    });

    it("gives a column from an older file an id so connections can hold on to it", () => {
        const parsed = dbTableSchema.parse({ columns: [{ name: "id", type: "uuid" }] });
        expect(parsed.columns[0].id).toEqual(expect.any(String));
        expect(parsed.columns[0].id.length).toBeGreaterThan(0);
    });

    function linkedTables() {
        const store = createDiagramStore(createDiagramDocument("erd"));
        const usersId = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "users", dbTable: table }), {
                x: 0,
                y: 0,
            });
        const ordersId = store.getState().addComponentNode(
            createComponentNodeData({
                title: "orders",
                dbTable: { columns: [{ id: "o-user", name: "user_id", type: "uuid" }] },
            }),
            { x: 600, y: 0 },
        );
        store.getState().connect({
            source: ordersId,
            sourceHandle: columnHandleId("o-user", "left"),
            target: usersId,
            targetHandle: columnHandleId("c-id", "right"),
        });
        store.getState().connect({
            source: ordersId,
            sourceHandle: "left",
            target: usersId,
            targetHandle: "right",
        });
        return { store, usersId, ordersId };
    }

    it("removes connections drawn to a column when that column is deleted", () => {
        const { store, usersId } = linkedTables();
        const users = store.getState().document.nodes.find((node) => node.id === usersId)!;
        if (users.type !== "component" || !users.data.dbTable) throw new Error("not a table");

        // renaming or reordering keeps the connection on the column
        store.getState().updateComponentNode(usersId, {
            ...users.data,
            dbTable: {
                columns: [...table.columns].reverse().map((c) => ({ ...c, name: c.name + "_x" })),
            },
        });
        expect(store.getState().document.edges).toHaveLength(2);

        store.getState().updateComponentNode(usersId, {
            ...users.data,
            dbTable: { columns: table.columns.filter((column) => column.id !== "c-id") },
        });
        const edges = store.getState().document.edges;
        expect(edges).toHaveLength(1);
        expect(edges[0].targetHandle).toBe("right");
    });

    it("keeps connections on their columns through an auto layout", () => {
        const { store } = linkedTables();
        const { nodes, edges } = store.getState().document;
        const result = autoLayoutDiagram(nodes, edges, "vertical");
        const columnEdge = result.edges.find((edge) => parseColumnHandle(edge.sourceHandle))!;

        expect(parseColumnHandle(columnEdge.sourceHandle)?.columnId).toBe("o-user");
        expect(parseColumnHandle(columnEdge.targetHandle)?.columnId).toBe("c-id");
        // a vertical layout picks top and bottom elsewhere, but a table only connects on its sides
        const frameEdge = result.edges.find((edge) => !parseColumnHandle(edge.sourceHandle))!;
        expect(["left", "right"]).toContain(frameEdge.sourceHandle);
        expect(["left", "right"]).toContain(frameEdge.targetHandle);
    });

    it("turns a column-to-column connection into a relationship and marks the foreign key", () => {
        const { store, ordersId } = linkedTables();
        const [columnEdge, frameEdge] = store.getState().document.edges;
        // orders.user_id (nullable) -> users.id (primary key): many orders, at most one user
        expect(columnEdge.data.line).toMatchObject({
            shape: "bezier",
            startMarker: "crow-zero-many",
            endMarker: "crow-zero-one",
        });
        const orders = store.getState().document.nodes.find((node) => node.id === ordersId)!;
        expect(orders.type === "component" && orders.data.dbTable?.columns[0].foreignKey).toBe(
            true,
        );
        // a connection between the tables themselves stays an ordinary arrow
        expect(frameEdge.data.line.endMarker).toBe("arrow-closed");
        // undo takes the foreign key mark back together with the connection
        store.getState().undo();
        store.getState().undo();
        const reverted = store.getState().document.nodes.find((node) => node.id === ordersId)!;
        expect(reverted.type === "component" && reverted.data.dbTable?.columns[0].foreignKey).toBe(
            undefined,
        );
    });

    it("reads crow's foot ends from the keys of both columns", () => {
        const pk = { id: "a", name: "id", type: "uuid", primaryKey: true };
        const fk = { id: "b", name: "user_id", type: "uuid", notNull: true };
        expect(inferColumnRelationship(pk, fk)).toEqual({
            startMarker: "crow-one",
            endMarker: "crow-zero-many",
            foreignKey: "target",
        });
        expect(inferColumnRelationship({ ...fk, notNull: false }, pk)).toEqual({
            startMarker: "crow-zero-many",
            endMarker: "crow-zero-one",
            foreignKey: "source",
        });
        expect(inferColumnRelationship(pk, { ...fk, unique: true }).foreignKey).toBeNull();
    });

    it("reads and writes a column typed on one line", () => {
        expect(parseColumnInput("  email   varchar(255) NN uq ")).toEqual({
            name: "email",
            type: "varchar(255)",
            notNull: true,
            unique: true,
        });
        expect(parseColumnInput("price numeric(10, 2)")).toEqual({
            name: "price",
            type: "numeric(10, 2)",
        });
        expect(parseColumnInput("id pk")).toEqual({
            name: "id",
            type: "varchar(255)",
            primaryKey: true,
        });
        expect(parseColumnInput("   ")).toBeNull();
        const column = { id: "x", name: "user_id", type: "uuid", foreignKey: true, notNull: true };
        expect(formatColumnInput(column)).toBe("user_id uuid fk nn");
        expect(parseColumnInput(formatColumnInput(column))).toEqual({
            name: "user_id",
            type: "uuid",
            foreignKey: true,
            notNull: true,
        });
    });

    it("keeps a column's default value and note", () => {
        const parsed = dbTableSchema.parse({
            columns: [
                {
                    id: "a",
                    name: "created_at",
                    type: "timestamp",
                    defaultValue: " now() ",
                    note: "UTC",
                },
            ],
        });
        expect(parsed.columns[0]).toMatchObject({ defaultValue: "now()", note: "UTC" });
    });

    it("reads spelled-out flags in a typed line", () => {
        expect(parseColumnInput("email varchar(255) required unique")).toMatchObject({
            name: "email",
            type: "varchar(255)",
            notNull: true,
            unique: true,
        });
        expect(parseColumnInput("id uuid primary")).toMatchObject({
            type: "uuid",
            primaryKey: true,
        });
        expect(parseColumnInput("user_id uuid ref notnull")).toMatchObject({
            foreignKey: true,
            notNull: true,
        });
    });
});
