import { describe, expect, it } from "vitest";
import { createDiagramStore } from "../store/diagram-store";
import { createComponentNodeData } from "../nodes/component/component-node.factory";
import { columnHandleId, type DbTable } from "../nodes/erd/table-model";
import { isUniqueSet, tableOf } from "../nodes/erd/table-relationship";
import { parseSignature, serializeSignature } from "../nodes/uml/signature";
import { parseMemberInput, formatMemberInput } from "../nodes/uml/class-model";
import { createDiagramDocument } from "./templates";
import { validateForeignKey } from "./design-validation";

const id = { id: "id", name: "id", type: "uuid", primaryKey: true };
const tenant = { ...id, id: "tenant", name: "tenant" };
const parent = { id: "parent", name: "parent", type: "uuid" };
function setup(table: DbTable) {
    const store = createDiagramStore(createDiagramDocument("test"));
    const data = createComponentNodeData({ title: "Items", dbTable: table });
    const nodeId = store.getState().addComponentNode(data, { x: 0, y: 0 });
    const graph = () => store.getState().document;
    const warnings = () =>
        validateForeignKey(graph().edges[0].data.foreignKey!, table, table, true);
    const connect = () =>
        store.getState().connect({
            source: nodeId,
            target: nodeId,
            sourceHandle: columnHandleId("parent", "right"),
            targetHandle: columnHandleId("id", "right"),
        });
    return { store, data, nodeId, graph, connect, warnings };
}
describe("database constraints", () => {
    it("retains legacy marker choices on load, edit and reverse", () => {
        const { graph, connect, nodeId, data } = setup({ columns: [id, parent] });
        connect();
        const legacy = structuredClone(graph());
        const edge = legacy.edges[0];
        delete edge.data.foreignKey;
        edge.data.line.startMarker = "diamond";
        const store = createDiagramStore(legacy);
        store.getState().updateComponentNode(nodeId, { ...data, title: "Team" });
        expect(store.getState().document.edges[0].data.foreignKey?.automatic).toBe(false);
        store.getState().reverseConnectionEdge(edge.id);
        expect(store.getState().document.edges[0].data.line.endMarker).toBe("diamond");
    });

    it("binds composite keys by ID, follows reverse and removes inferred flags", () => {
        const { store, graph, nodeId, connect, warnings } = setup({
            columns: [id, tenant, parent, { ...parent, name: "scope", id: "scope" }],
        });
        connect();
        const edge = graph().edges[0],
            fk = edge.data.foreignKey!;
        expect(warnings()).toContain("Foreign key must reference a primary or unique key.");
        store.getState().updateConnectionEdge(edge.id, {
            ...edge.data,
            foreignKey: {
                ...fk,
                onDelete: "Cascade",
                pairs: [...fk.pairs, { source: "scope", target: "tenant" }],
            },
        });
        expect(warnings()).toEqual([]);
        store.getState().reverseConnectionEdge(edge.id);
        expect(graph().edges[0].data.foreignKey).toMatchObject({
            owner: "target",
            onDelete: "Cascade",
            pairs: [
                { source: "id", target: "parent" },
                { source: "tenant", target: "scope" },
            ],
        });
        expect(warnings()).toEqual([]);
        expect(
            tableOf(graph().nodes.find((n) => n.id === nodeId))?.columns.filter(
                (c) => c.foreignKey,
            ),
        ).toHaveLength(2);
        store.getState().deleteEdge(edge.id);
        expect(tableOf(graph().nodes[0])?.columns.some((c) => c.foreignKey)).toBe(false);
    });
    it("updates optionality and uniqueness until the user overrides the markers", () => {
        const { store, data, graph, nodeId, connect } = setup({ columns: [id, parent] });
        connect();
        expect(graph().edges[0].data.line).toMatchObject({
            startMarker: "crow-zero-many",
            endMarker: "crow-zero-one",
        });
        store.getState().updateComponentNode(nodeId, {
            ...data,
            dbTable: { columns: [id, { ...parent, unique: true, notNull: true }] },
        });
        const edge = graph().edges[0];
        expect(edge.data.line).toMatchObject({
            startMarker: "crow-zero-one",
            endMarker: "crow-one",
        });
        store.getState().updateConnectionEdge(edge.id, {
            ...edge.data,
            line: { ...edge.data.line, endMarker: "arrow" },
        });
        store.getState().updateComponentNode(nodeId, data);
        expect(graph().edges[0].data.line.endMarker).toBe("arrow");
    });
    it("distinguishes a single primary key from a composite and partial uniqueness", () => {
        expect(isUniqueSet({ columns: [id, tenant] }, ["id"])).toBe(false);
        expect(isUniqueSet({ columns: [id] }, ["id"])).toBe(true);
        const table: DbTable = {
            columns: [parent],
            indexes: [
                {
                    name: "idx",
                    id: "a",
                    kind: "Unique index",
                    condition: "active",
                    parts: [{ column: "parent", direction: "DESC" }],
                },
            ],
        };
        expect(isUniqueSet(table, ["parent"])).toBe(false);
    });
    it("warns about incompatible foreign key types and nullability", () => {
        const { store, graph, connect, warnings } = setup({
            columns: [id, { ...parent, type: "text", notNull: true }],
        });
        connect();
        const edge = graph().edges[0];
        store.getState().updateConnectionEdge(edge.id, {
            ...edge.data,
            foreignKey: { ...edge.data.foreignKey!, onUpdate: "Set null" },
        });
        expect(warnings()).toEqual(
            expect.arrayContaining([
                "parent and id have different types.",
                "parent cannot be set to null.",
            ]),
        );
    });
});
describe("class model", () => {
    it("round trips nested types, arguments and quoted defaults", () => {
        const text = 'map<T, K>(items: Map<K, List<T>>, key: string = "a,b"): List<T>';
        const parsed = parseSignature(text, true);
        expect(parsed.parameters).toHaveLength(2);
        expect(serializeSignature(parsed, true)).toBe(text);
        const field = "- static constant tags: List<T> = []";
        for (const alias of ["readonly", "const", "final"]) {
            expect(parseMemberInput(alias + " id: int", "field", "-")?.modifiers).toEqual([
                "constant",
            ]);
        }
        expect(formatMemberInput(parseMemberInput(field, "field", "+")!, "field")).toBe(field);
    });
});
