import { describe, expect, it } from "vitest";
import { matchRelationship } from "@/features/diagram/edges/connection/relationship-presets";
import { normalizeComponentNode } from "@/features/diagram/nodes/component/component-node.factory";
import { parseColumnHandle } from "@/features/diagram/nodes/erd/table-model";
import { createErdTemplateDocument } from "./erd-template";

describe("erd template", () => {
    const document = createErdTemplateDocument("template");

    it("links every foreign key to the key it references, column to column", () => {
        const columns = new Map(
            document.nodes.flatMap((node) =>
                node.type === "component"
                    ? (node.data.dbTable?.columns ?? []).map(
                          (column) => [column.id, column] as const,
                      )
                    : [],
            ),
        );
        for (const edge of document.edges) {
            const from = columns.get(parseColumnHandle(edge.sourceHandle)!.columnId)!;
            const to = columns.get(parseColumnHandle(edge.targetHandle)!.columnId)!;
            expect(from.foreignKey).toBe(true);
            expect(to.primaryKey).toBe(true);
        }
        const foreignKeys = [...columns.values()].filter((column) => column.foreignKey);
        expect(foreignKeys).toHaveLength(document.edges.length);
    });

    it("reads many-to-one relationships from the keys, a composite key included", () => {
        const relationship = (id: string) =>
            matchRelationship("erd", document.edges.find((edge) => edge.id === id)!.data.line);
        expect(relationship("orders-user")).toBe("many-to-one");
        expect(relationship("items-order")).toBe("many-to-one");
        expect(relationship("addresses-user")).toBe("many-to-one");
        expect(relationship("items-product")).toBe("many-to-one");
        // an optional category is zero or one
        expect(
            document.edges.find((edge) => edge.id === "products-category")!.data.line.endMarker,
        ).toBe("crow-zero-one");
    });

    it("keeps its tables, defaults and notes through a save and reload", () => {
        for (const node of document.nodes) {
            expect(normalizeComponentNode(node)?.data).toEqual(node.data);
        }
        expect(document.nodes.map((node) => node.id)).toEqual([
            "users",
            "orders",
            "order_items",
            "products",
            "addresses",
            "categories",
        ]);
    });

    it("lays the order chain out straight and the side tables as mirror images", () => {
        const edges = new Map(document.edges.map((edge) => [edge.id, edge]));
        const straight = ["orders-user", "items-order", "items-product"];
        for (const id of straight) expect(edges.get(id)!.data.line.shape).toBe("straight");
        expect(edges.get("addresses-user")!.data.line.shape).toBe("bezier");
        expect(edges.get("products-category")!.data.line.shape).toBe("bezier");
        expect(document.edges.every((edge) => edge.data.line.shape !== "smooth-step")).toBe(true);

        const node = (id: string) => document.nodes.find((item) => item.id === id)!;
        const rowCentre = (tableId: string, columnId: string) => {
            const table = node(tableId);
            const index =
                table.type === "component"
                    ? table.data.dbTable!.columns.findIndex((column) => column.id === columnId)
                    : -1;
            return table.position.y + index * 28;
        };
        // each straight line joins two rows at the same height
        for (const id of straight) {
            const edge = edges.get(id)!;
            expect(rowCentre(edge.source, parseColumnHandle(edge.sourceHandle)!.columnId)).toBe(
                rowCentre(edge.target, parseColumnHandle(edge.targetHandle)!.columnId),
            );
        }
        // equal gaps along the top row, and both side tables on one line
        const top = ["users", "orders", "order_items", "products"].map(node);
        const gaps = top
            .slice(1)
            .map((table, index) => table.position.x - top[index].position.x - top[index].width!);
        expect(new Set(gaps).size).toBe(1);
        expect(node("addresses").position.y).toBe(node("categories").position.y);
    });
});
