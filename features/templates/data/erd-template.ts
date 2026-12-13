import type { ConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.types";
import type { ComponentNode } from "@/features/diagram/nodes/component/component-node.types";
import {
    columnHandleId,
    inferColumnRelationship,
    parseColumnInput,
    type TableColumn,
} from "@/features/diagram/nodes/erd/table-model";
import { diagramSchemaVersion, type DiagramDocument } from "@/features/diagram/model/types";
import type { DiagramTemplate } from "@/features/templates/model/types";
import { component, relation } from "./template-helpers";

/**
 * Columns written the way they are typed on a table, "name type pk fk nn uq". Ids are fixed,
 * "<table>.<column>", so the template is the same on every render.
 */
function columns(table: string, ...lines: (string | [string, Partial<TableColumn>])[]) {
    return lines.map((entry): TableColumn => {
        const [line, extra] = typeof entry === "string" ? [entry, {}] : entry;
        const column = parseColumnInput(line)!;
        return { ...column, ...extra, id: `${table}.${column.name}` };
    });
}

function table(id: string, tableColumns: TableColumn[]): ComponentNode {
    return component(id, 0, 0, {
        title: id,
        icon: "database",
        layout: "vertical",
        appearance: { preset: "slate", shadow: true },
        dbTable: { columns: tableColumns },
    });
}

export function createErdTemplateDocument(diagramId: string): DiagramDocument {
    // Template definitions are deterministic so Next.js can safely prerender their preview pages.
    // A fresh timestamp is applied when a user creates a project from this document.
    const timestamp = "2026-01-01T00:00:00.000Z";

    // A shop's schema, symmetric about its centre. The order chain runs along the top, users,
    // orders, order lines and products, each foreign key row level with the key it references so
    // those lines are dead straight. Addresses and categories hang below the two outer tables,
    // mirrored, on curved lines. A column row sits 28px below the one above it, so a table is
    // raised or lowered by whole rows to line its key up.
    const ROW = 28;
    const tables = [
        table(
            "users",
            columns("users", "id uuid pk", "email varchar(255) nn uq", "name varchar(120) nn", [
                "created_at timestamptz nn",
                { defaultValue: "now()" },
            ]),
        ),
        table(
            "orders",
            columns(
                "orders",
                "id uuid pk",
                "user_id uuid fk nn",
                [
                    "status varchar(20) nn",
                    { defaultValue: "'pending'", note: "pending, paid, shipped or cancelled." },
                ],
                "total numeric(10,2) nn",
                ["placed_at timestamptz nn", { defaultValue: "now()" }],
            ),
        ),
        table(
            "order_items",
            columns(
                "order_items",
                ["order_id uuid pk fk nn", { note: "With product_id, the composite key." }],
                "product_id uuid pk fk nn",
                ["quantity integer nn", { defaultValue: "1" }],
                "unit_price numeric(10,2) nn",
            ),
        ),
        table(
            "products",
            columns(
                "products",
                "id uuid pk",
                "category_id uuid fk",
                "sku varchar(40) nn uq",
                "name varchar(160) nn",
                "price numeric(10,2) nn",
                ["stock integer nn", { defaultValue: "0" }],
            ),
        ),
    ];
    // Equal gaps between the top tables; users and products sit one row lower than the middle
    // pair, because their keys meet the second row of orders and of order_items.
    const GAP = 160;
    const TOP = 40;
    const offsets = [ROW, 0, 0, ROW];
    let x = 40;
    const top = tables.map((node, index) => {
        const placed = { ...node, position: { x, y: TOP + offsets[index] } };
        x += (node.width ?? 0) + GAP;
        return placed;
    });
    const [users, , , products] = top;
    const lowest = Math.max(...top.map((node) => node.position.y + (node.height ?? 0)));
    const below = lowest + 120;
    const addresses = table(
        "addresses",
        columns(
            "addresses",
            "id uuid pk",
            "user_id uuid fk nn",
            "line1 varchar(120) nn",
            "city varchar(80) nn",
            "country char(2) nn",
        ),
    );
    const categories = table(
        "categories",
        columns("categories", "id uuid pk", "name varchar(80) nn uq", "slug varchar(80) nn uq"),
    );
    // Addresses sit under users and categories under products, each moved the same distance in
    // toward the middle, so the lines out to the outer side bow into two mirrored curves.
    const INSET = 160;
    const nodes: ComponentNode[] = [
        ...top,
        { ...addresses, position: { x: users.position.x + INSET, y: below } },
        {
            ...categories,
            position: {
                x: products.position.x + (products.width ?? 0) - (categories.width ?? 0) - INSET,
                y: below,
            },
        },
    ];

    const column = (id: string) => {
        const tableId = id.split(".")[0];
        const found = nodes
            .find((node) => node.id === tableId)
            ?.data.dbTable?.columns.find((item) => item.id === id);
        if (!found) throw new Error(`Unknown column ${id}`);
        return found;
    };
    // Each line runs from the foreign key to the key it references, with the crow's feet the
    // editor would draw for the same two columns.
    const reference = (
        id: string,
        from: string,
        fromSide: "left" | "right",
        to: string,
        toSide: "left" | "right",
        shape: "straight" | "bezier" = "straight",
    ): ConnectionEdge => {
        const { startMarker, endMarker } = inferColumnRelationship(column(from), column(to));
        return relation({
            id,
            source: from.split(".")[0],
            target: to.split(".")[0],
            sourceHandle: columnHandleId(from, fromSide),
            targetHandle: columnHandleId(to, toSide),
            startMarker,
            endMarker,
            shape,
        });
    };

    const edges: ConnectionEdge[] = [
        reference("orders-user", "orders.user_id", "left", "users.id", "right"),
        reference("items-order", "order_items.order_id", "left", "orders.id", "right"),
        reference("items-product", "order_items.product_id", "right", "products.id", "left"),
        reference("addresses-user", "addresses.user_id", "left", "users.id", "left", "bezier"),
        reference(
            "products-category",
            "products.category_id",
            "right",
            "categories.id",
            "right",
            "bezier",
        ),
    ];

    return {
        schemaVersion: diagramSchemaVersion,
        id: diagramId,
        title: "ERD Schema",
        createdAt: timestamp,
        updatedAt: timestamp,
        viewport: { x: 0, y: 0, zoom: 1 },
        nodes,
        edges,
    };
}

export const erdTemplate: DiagramTemplate = {
    id: "erd",
    title: "ERD Schema",
    category: "Data modeling",
    createDocument: createErdTemplateDocument,
};
