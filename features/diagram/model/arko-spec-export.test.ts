import { describe, expect, it } from "vitest";
import { buildDiagramFromSpec } from "./arko-spec";
import { documentToSpec } from "./arko-spec-export";

const source = {
    format: "arko-spec",
    version: 1,
    title: "Shop",
    groups: [{ id: "g", label: "Backend", color: "blue" }],
    nodes: [
        {
            id: "web",
            label: "Web",
            icon: "globe",
            color: "green",
            style: { borderStyle: "dashed" },
        },
        { id: "api", label: "API", group: "g", locked: true },
        { id: "note", kind: "text", label: "Hello", bold: true },
        { id: "box", shape: "hexagon", label: "Hex" },
        {
            id: "cls",
            label: "Account",
            class: { type: "interface", fields: ["- id: string"], methods: ["+ pay(): void"] },
        },
        { id: "users", label: "users", table: { columns: ["id uuid pk", "name text nn"] } },
        {
            id: "orders",
            label: "orders",
            table: { columns: ["id uuid pk", "user_id uuid nn"] },
        },
    ],
    edges: [
        {
            from: "web",
            to: "api",
            label: "https",
            animation: { mode: "text", text: "req", speed: "fast" },
            fromMultiplicity: "1",
            toMultiplicity: "0..*",
            color: "#ff0000",
        },
        { from: "api", to: "cls", relationship: "dependency" },
        { from: "orders", to: "users", fromColumn: "user_id", toColumn: "id", onDelete: "cascade" },
    ],
};

describe("document to spec", () => {
    it("builds the same diagram again from the exported spec", () => {
        const first = buildDiagramFromSpec(source);
        const spec = documentToSpec(first);
        const second = buildDiagramFromSpec(spec);
        expect(second.nodes.map((n) => [n.id, n.type, n.position])).toEqual(
            first.nodes.map((n) => [n.id, n.type, n.position]),
        );
        expect(second.nodes.map((n) => [n.width, n.height])).toEqual(
            first.nodes.map((n) => [n.width, n.height]),
        );
        const plain = (data: unknown) => ({ ...(data as object), fixedSize: undefined });
        expect(second.nodes.map((n) => plain(n.data))).toEqual(
            first.nodes.map((n) => plain(n.data)),
        );
        expect(second.edges.map((e) => e.data.label)).toEqual(first.edges.map((e) => e.data.label));
        expect(second.edges.map((e) => e.data.line.startMarker)).toEqual(
            first.edges.map((e) => e.data.line.startMarker),
        );
        expect(second.edges.map((e) => e.data.animation)).toEqual(
            first.edges.map((e) => e.data.animation),
        );
        expect(second.edges[2].data.foreignKey?.onDelete).toBe("Cascade");
    });
});

describe("sequence export", () => {
    it("builds the same block again from the exported spec", () => {
        const first = buildDiagramFromSpec({
            format: "arko-spec",
            version: 1,
            title: "Flows",
            nodes: [
                {
                    id: "s",
                    label: "Login",
                    sequence: {
                        participants: ["a", "b"],
                        messages: [
                            { from: "a", to: "b", label: "hi" },
                            { fragment: "loop", messages: [{ from: "b", to: "b" }] },
                        ],
                    },
                },
            ],
        });
        const again = buildDiagramFromSpec(documentToSpec(first));
        const [before] = first.nodes;
        const [after] = again.nodes;
        expect(after?.type).toBe("sequence");
        expect([after?.width, after?.height]).toEqual([before?.width, before?.height]);
        expect(documentToSpec(again)).toEqual(documentToSpec(first));
    });
});
