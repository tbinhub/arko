import { describe, expect, it } from "vitest";
import { createDiagramDocument } from "./templates";
import { parseArkoFile, serializeArkoFile } from "./arko-file";
import { createComponentNode } from "@/features/diagram/nodes/component/component-node.factory";

describe("arko file", () => {
    it("round-trips a diagram", () => {
        const document = createDiagramDocument("d1");
        document.title = "My system";
        document.nodes = [createComponentNode({ x: 10, y: 20 })];

        const parsed = parseArkoFile(serializeArkoFile(document));

        expect(parsed.title).toBe("My system");
        expect(parsed.nodes).toHaveLength(1);
        expect(parsed.nodes[0].position).toEqual({ x: 10, y: 20 });
    });

    it("rejects files that are not Arko diagrams", () => {
        expect(() => parseArkoFile("nope")).toThrow(/not a valid Arko file/);
        expect(() => parseArkoFile(JSON.stringify({ format: "other" }))).toThrow(
            /not a valid Arko file/,
        );
        expect(() =>
            parseArkoFile(JSON.stringify({ format: "arko-diagram", version: 99, diagram: {} })),
        ).toThrow(/newer version/);
    });

    it("drops broken nodes and dangling edges", () => {
        const text = JSON.stringify({
            format: "arko-diagram",
            version: 1,
            diagram: {
                title: "",
                nodes: [{ type: "bogus" }],
                edges: [{ id: "e", source: "a", target: "b" }],
            },
        });

        const parsed = parseArkoFile(text);

        expect(parsed.title).toBe("Imported diagram");
        expect(parsed.nodes).toEqual([]);
        expect(parsed.edges).toEqual([]);
    });
});
