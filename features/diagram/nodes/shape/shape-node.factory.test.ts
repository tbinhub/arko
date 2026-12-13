import { describe, expect, it } from "vitest";
import { shapeKindDefinitions, shapeKinds } from "./shape-node.constants";
import { createShapeNode, normalizeShapeNode } from "./shape-node.factory";

describe("shape node factory", () => {
    it("creates every kind at its default size", () => {
        for (const kind of shapeKinds) {
            const { width, height } = shapeKindDefinitions[kind];
            expect(createShapeNode(kind, { x: 16, y: 32 })).toMatchObject({
                type: "shape",
                position: { x: 16, y: 32 },
                width,
                height,
                data: { kind },
            });
        }
    });

    it("starts text with a label and shapes empty", () => {
        expect(createShapeNode("text", { x: 0, y: 0 }).data).toMatchObject({ text: "Content" });
        expect(createShapeNode("ellipse", { x: 0, y: 0 }).data.text).toBe("");
    });

    it("restores a saved shape and falls back on invalid data", () => {
        const node = createShapeNode("diamond", { x: 0, y: 0 }, { parentId: "group-1" });
        const restored = normalizeShapeNode({
            ...node,
            data: {
                ...node.data,
                preset: "chartreuse",
                fontSize: "huge",
                align: "justify",
                backgroundColor: "red",
                borderColor: "#12",
                borderStyle: "wavy",
                borderWidth: 9,
                backgroundTransparent: "yes",
                shadow: "yes",
            },
        });

        expect(restored).toMatchObject({
            parentId: "group-1",
            data: {
                kind: "diamond",
                preset: "default",
                fontSize: "md",
                align: "center",
                backgroundColor: null,
                borderColor: null,
                borderStyle: "solid",
                borderWidth: 2,
                backgroundTransparent: false,
                shadow: false,
            },
        });
        expect(normalizeShapeNode({ ...node, width: -1 })).toBeNull();
    });

    it("keeps a locked shape from being dragged after reload", () => {
        const node = createShapeNode("rectangle", { x: 0, y: 0 }, { data: { locked: true } });

        expect(node.draggable).toBe(false);
        expect(normalizeShapeNode(node)?.draggable).toBe(false);
    });

    it("reads the retired rounded and triangle kinds as rectangles", () => {
        const node = createShapeNode("rectangle", { x: 0, y: 0 });

        for (const kind of ["rounded", "triangle"]) {
            const saved = { ...node, data: { ...node.data, kind } };
            expect(normalizeShapeNode(saved)?.data.kind).toBe("rectangle");
        }
    });
});
