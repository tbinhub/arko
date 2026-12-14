import { describe, expect, it } from "vitest";
import { matchRelationship } from "@/features/diagram/edges/connection/relationship-presets";
import { normalizeComponentNode } from "@/features/diagram/nodes/component/component-node.factory";
import { createUmlClassTemplateDocument } from "./uml-class-template";

describe("uml class template", () => {
    const document = createUmlClassTemplateDocument("template");
    const nodes = new Map(document.nodes.map((node) => [node.id, node]));
    const relationship = (id: string) =>
        matchRelationship("uml", document.edges.find((edge) => edge.id === id)!.data.line);

    it("models a shop domain with every kind of class", () => {
        const kinds = document.nodes.map((node) =>
            node.type === "component" ? (node.data.umlClass?.kind ?? "class") : null,
        );
        expect(new Set(kinds)).toEqual(new Set(["abstract", "interface", "class", "enumeration"]));
        expect(
            document.edges.every((edge) => nodes.has(edge.source) && nodes.has(edge.target)),
        ).toBe(true);
        // every class survives a save and reload unchanged
        for (const node of document.nodes) {
            expect(normalizeComponentNode(node)?.data).toEqual(node.data);
        }
    });

    it("draws each UML relationship with its standard notation", () => {
        expect(relationship("customer-is-user")).toBe("inheritance");
        expect(relationship("admin-is-user")).toBe("inheritance");
        expect(relationship("stripe-implements-gateway")).toBe("realization");
        expect(relationship("admin-manages-products")).toBe("dependency");
        expect(relationship("order-has-items")).toBe("composition");
        expect(relationship("item-of-product")).toBe("association");
        expect(document.edges.every((edge) => !edge.data.animation.enabled)).toBe(true);
        // straight lines between neighbours, elbows only for the mirrored inheritance lines
        expect(document.edges.every((edge) => edge.data.line.shape !== "bezier")).toBe(true);
        expect(
            document.edges
                .filter((edge) => edge.data.line.shape === "smooth-step")
                .map((edge) => edge.id),
        ).toEqual(["customer-is-user", "admin-is-user"]);
    });

    it("centres the classes on a symmetric grid so straight lines run level", () => {
        const centre = (id: string) => {
            const node = nodes.get(id)!;
            return {
                x: node.position.x + node.width! / 2,
                y: node.position.y + node.height! / 2,
            };
        };
        expect(centre("customer").x).toBe(centre("order").x);
        expect(centre("order").y).toBe(centre("order-item").y);
        expect(centre("order-item").y).toBe(centre("product").y);
        expect(centre("admin").x).toBe(centre("product").x);
        expect(centre("user").x * 2).toBe(centre("customer").x + centre("admin").x);
    });

    it("keeps the classes from overlapping", () => {
        const rects = document.nodes.map((node) => ({
            left: node.position.x,
            top: node.position.y,
            right: node.position.x + (node.width ?? 0),
            bottom: node.position.y + (node.height ?? 0),
        }));
        for (const [index, a] of rects.entries()) {
            for (const b of rects.slice(index + 1)) {
                const apart =
                    a.right + 40 <= b.left ||
                    b.right + 40 <= a.left ||
                    a.bottom + 40 <= b.top ||
                    b.bottom + 40 <= a.top;
                expect(apart).toBe(true);
            }
        }
    });
});
