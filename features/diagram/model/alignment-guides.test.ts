import { describe, expect, it } from "vitest";
import { getNodeAlignment, type AlignmentNode } from "./alignment-guides";

const reference: AlignmentNode = {
    id: "reference",
    position: { x: 200, y: 160 },
    width: 120,
    height: 120,
};

describe("node alignment guides", () => {
    it("snaps matching centers on both axes", () => {
        const dragged: AlignmentNode = {
            id: "dragged",
            position: { x: 196, y: 164 },
            width: 120,
            height: 120,
        };

        const alignment = getNodeAlignment(dragged, [dragged, reference], 6);
        expect(alignment?.position).toEqual({ x: 200, y: 160 });
        expect(alignment?.vertical.map(({ coordinate }) => coordinate)).toEqual([200, 260, 320]);
        expect(alignment?.horizontal.map(({ coordinate }) => coordinate)).toEqual([160, 220, 280]);
    });

    it("snaps the centers of differently sized nodes", () => {
        const large: AlignmentNode = {
            id: "large",
            position: { x: 100, y: 100 },
            width: 280,
            height: 200,
        };
        const dragged: AlignmentNode = {
            id: "dragged",
            position: { x: 188, y: 147 },
            width: 120,
            height: 120,
        };

        const alignment = getNodeAlignment(dragged, [dragged, large], 10);
        expect(alignment?.position).toEqual({ x: 180, y: 140 });
        expect(alignment?.vertical.map(({ coordinate }) => coordinate)).toEqual([240]);
        expect(alignment?.horizontal.map(({ coordinate }) => coordinate)).toEqual([200]);
    });

    it("does not snap outside the threshold", () => {
        const dragged: AlignmentNode = {
            id: "dragged",
            position: { x: 50, y: 420 },
            width: 120,
            height: 72,
        };

        expect(getNodeAlignment(dragged, [dragged, reference], 6)).toBeNull();
    });

    it("snaps to an equal gap between two neighbours", () => {
        const left = { id: "a", position: { x: 0, y: 0 }, width: 100, height: 100 };
        const right = { id: "b", position: { x: 400, y: 0 }, width: 100, height: 100 };
        const dragged = { id: "c", position: { x: 195, y: 0 }, width: 100, height: 100 };

        const alignment = getNodeAlignment(dragged, [left, right, dragged], 10);

        expect(alignment?.position.x).toBe(200);
        expect(alignment?.spacing).toHaveLength(2);
        expect(alignment?.spacing.map(({ start, end }) => end - start)).toEqual([100, 100]);
    });

    it("repeats the gap of two nodes in a row", () => {
        const first = { id: "a", position: { x: 0, y: 0 }, width: 100, height: 100 };
        const second = { id: "b", position: { x: 160, y: 0 }, width: 100, height: 100 };
        const dragged = { id: "c", position: { x: 325, y: 0 }, width: 100, height: 100 };

        const alignment = getNodeAlignment(dragged, [first, second, dragged], 10);

        expect(alignment?.position.x).toBe(320);
    });

    it("still shows equal gaps when the node also lines up with a node in another row", () => {
        const left = { id: "a", position: { x: 0, y: 0 }, width: 100, height: 100 };
        const right = { id: "b", position: { x: 400, y: 0 }, width: 100, height: 100 };
        // Sits in the column of a node far below, which aligns it on x at the same spot
        const below = { id: "d", position: { x: 200, y: 600 }, width: 100, height: 100 };
        const dragged = { id: "c", position: { x: 204, y: 0 }, width: 100, height: 100 };

        const alignment = getNodeAlignment(dragged, [left, right, below, dragged], 10);

        expect(alignment?.position.x).toBe(200);
        expect(alignment?.vertical.length).toBeGreaterThan(0);
        expect(alignment?.spacing).toHaveLength(2);
    });
});
