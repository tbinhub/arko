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
        expect(document.nodes.map((node) => node.id)).toEqual(order);
    });

    const order = ["addresses", "users", "orders", "order_items", "products", "categories"];

    it("centres the hubs between mirrored pairs without overlapping tables", () => {
        const [addresses, users, orders, items, products, categories] = order.map((id) => {
            const { position, width, height } = document.nodes.find((node) => node.id === id)!;
            return {
                x: position.x + width! / 2,
                y: position.y + height! / 2,
                left: position.x,
                right: position.x + width!,
                top: position.y,
                bottom: position.y + height!,
            };
        });

        expect(users.x).toBe(products.x);
        expect(users.y).toBeLessThan(addresses.y);
        expect(products.y).toBeGreaterThan(categories.y);
        expect(addresses.bottom).toBeLessThan(categories.top);
        expect(orders.bottom).toBeLessThan(items.top);
        expect(users.bottom).toBeLessThan(products.top);
        for (const [left, hub, right] of [
            [addresses, users, orders],
            [categories, products, items],
        ]) {
            expect(left.y).toBe(right.y);
            expect(hub.x - left.x).toBe(right.x - hub.x);
            expect(left.right).toBeLessThan(hub.left);
            expect(hub.right).toBeLessThan(right.left);
        }
    });

    it("routes the order link outside the right column and the other links between tables", () => {
        for (const edge of document.edges) {
            expect(edge.data.line.shape).toBe("smooth-step");
            const source = document.nodes.find((node) => node.id === edge.source)!;
            const target = document.nodes.find((node) => node.id === edge.target)!;
            const sides = [
                parseColumnHandle(edge.sourceHandle)!.side,
                parseColumnHandle(edge.targetHandle)!.side,
            ];
            if (edge.id === "items-order") {
                expect(sides).toEqual(["right", "right"]);
            } else {
                expect(sides).toEqual(
                    source.position.x < target.position.x ? ["right", "left"] : ["left", "right"],
                );
            }
        }
    });
});
