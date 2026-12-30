import { describe, expect, it } from "vitest";
import { createSequenceNode, normalizeSequenceNode } from "./sequence-node.factory";

describe("sequence node", () => {
    it("ignores a saved size and keeps the content", () => {
        const node = createSequenceNode({ x: 10, y: 20 });
        const saved = JSON.parse(JSON.stringify({ ...node, width: 5, height: 5 }));
        expect(normalizeSequenceNode(saved)).toEqual(node);
        expect(normalizeSequenceNode({ ...saved, position: null })).toBeNull();
    });
    it("cannot be dragged while it is locked", () => {
        const node = createSequenceNode({ x: 0, y: 0 });
        const locked = createSequenceNode(node.position, { data: { ...node.data, locked: true } });
        expect(locked.draggable).toBe(false);
    });
});
