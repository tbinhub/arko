import type { ConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.types";
import type { ComponentNode } from "@/features/diagram/nodes/component/component-node.types";
import type { Member, UmlClass } from "@/features/diagram/nodes/uml/class-model";
import { diagramSchemaVersion, type DiagramDocument } from "@/features/diagram/model/types";
import type { DiagramTemplate } from "@/features/templates/model/types";
import { alignGrid, component, relation } from "./template-helpers";

type Preset = "blue" | "violet" | "amber" | "green";

/** Members written as "- name: type", "+ static find(): T" or "+ abstract area(): number". */
function members(...lines: string[]): Member[] {
    return lines.map((line) => {
        const [visibility, ...rest] = line.split(" ");
        const member: Member = { visibility: visibility as Member["visibility"], signature: "" };
        while (rest[0] === "static" || rest[0] === "abstract") {
            member[rest.shift() as "static" | "abstract"] = true;
        }
        member.signature = rest.join(" ");
        return member;
    });
}

function umlClass(id: string, title: string, preset: Preset, umlClass: UmlClass): ComponentNode {
    return component(id, 0, 0, {
        title,
        icon: "braces",
        layout: "vertical",
        appearance: { preset, shadow: true },
        umlClass,
    });
}

export function createUmlClassTemplateDocument(diagramId: string): DiagramDocument {
    // Template definitions are deterministic so Next.js can safely prerender their preview pages.
    // A fresh timestamp is applied when a user creates a project from this document.
    const timestamp = "2026-01-01T00:00:00.000Z";

    // An online shop's domain on a three-column grid, centred on one axis: the account hierarchy
    // on top, the order aggregate across the middle, and the order status and the payment port
    // below. Every class shares its column's centre line and its row's, so the relationships
    // between neighbours run dead straight; only the two inheritance lines bend, as mirrored elbows.
    const user = umlClass("user", "User", "blue", {
        kind: "abstract",
        fields: members("- id: UUID", "- email: string", "# createdAt: Date"),
        methods: members("+ abstract displayName(): string", "+ login(pwd: string): bool"),
    });
    const customer = umlClass("customer", "Customer", "blue", {
        fields: members("- address: Address", "- points: int"),
        methods: members("+ placeOrder(): Order"),
    });
    const admin = umlClass("admin", "Admin", "blue", {
        fields: members("- role: Role"),
        methods: members("+ refund(o: Order): void"),
    });
    const order = umlClass("order", "Order", "green", {
        fields: members("- id: UUID", "- status: OrderStatus", "- placedAt: Date"),
        methods: members("+ total(): Money", "+ addItem(p: Product): void", "+ cancel(): void"),
    });
    const orderItem = umlClass("order-item", "OrderItem", "green", {
        fields: members("- quantity: int", "- unitPrice: Money"),
        methods: members("+ subtotal(): Money"),
    });
    const product = umlClass("product", "Product", "green", {
        fields: members("- sku: string", "- name: string", "- price: Money"),
        methods: members("+ static find(sku: string): Product"),
    });
    const orderStatus = umlClass("order-status", "OrderStatus", "amber", {
        kind: "enumeration",
        values: ["PENDING", "PAID", "SHIPPED", "CANCELLED"],
        fields: [],
        methods: [],
        collapsedSections: { fields: true, methods: true },
    });
    const paymentGateway = umlClass("payment-gateway", "PaymentGateway", "violet", {
        kind: "interface",
        fields: [],
        methods: members("+ charge(o: Order): Receipt", "+ refund(id: string): void"),
        collapsedSections: { fields: true },
    });
    const stripeGateway = umlClass("stripe-gateway", "StripeGateway", "violet", {
        fields: members("- apiKey: string"),
        methods: members("+ charge(o: Order): Receipt", "+ refund(id: string): void"),
    });
    const nodes = alignGrid(
        [
            [null, user, null],
            [customer, null, admin],
            [order, orderItem, product],
            [orderStatus, paymentGateway, stripeGateway],
        ],
        [220, 700, 1180],
        40,
        120,
    );

    const edges: ConnectionEdge[] = [
        relation({
            id: "customer-is-user",
            source: "customer",
            target: "user",
            sourceHandle: "top",
            targetHandle: "left",
            startMarker: "none",
            endMarker: "triangle-open",
            shape: "smooth-step",
        }),
        relation({
            id: "admin-is-user",
            source: "admin",
            target: "user",
            sourceHandle: "top",
            targetHandle: "right",
            startMarker: "none",
            endMarker: "triangle-open",
            shape: "smooth-step",
        }),
        relation({
            id: "customer-places-orders",
            source: "customer",
            target: "order",
            sourceHandle: "bottom",
            targetHandle: "top",
            label: "places",
            startMarker: "none",
            endMarker: "arrow",
            startMultiplicity: "1",
            endMultiplicity: "0..*",
        }),
        relation({
            id: "order-has-items",
            source: "order",
            target: "order-item",
            sourceHandle: "right",
            targetHandle: "left",
            startMarker: "diamond",
            endMarker: "none",
            startMultiplicity: "1",
            endMultiplicity: "1..*",
        }),
        relation({
            id: "item-of-product",
            source: "order-item",
            target: "product",
            sourceHandle: "right",
            targetHandle: "left",
            startMarker: "none",
            endMarker: "arrow",
            startMultiplicity: "0..*",
            endMultiplicity: "1",
        }),
        relation({
            id: "admin-manages-products",
            source: "admin",
            target: "product",
            sourceHandle: "bottom",
            targetHandle: "top",
            label: "manages",
            startMarker: "none",
            endMarker: "arrow",
            style: "dashed",
        }),
        relation({
            id: "order-status",
            source: "order",
            target: "order-status",
            sourceHandle: "bottom",
            targetHandle: "top",
            label: "status",
            startMarker: "none",
            endMarker: "arrow",
            endMultiplicity: "1",
        }),
        relation({
            id: "stripe-implements-gateway",
            source: "stripe-gateway",
            target: "payment-gateway",
            sourceHandle: "left",
            targetHandle: "right",
            startMarker: "none",
            endMarker: "triangle-open",
            style: "dashed",
        }),
    ];

    return {
        schemaVersion: diagramSchemaVersion,
        id: diagramId,
        title: "Class Architecture",
        createdAt: timestamp,
        updatedAt: timestamp,
        viewport: { x: 0, y: 0, zoom: 1 },
        nodes,
        edges,
    };
}

export const umlClassTemplate: DiagramTemplate = {
    id: "uml-class",
    title: "Class Architecture",
    category: "Software design",
    createDocument: createUmlClassTemplateDocument,
};
