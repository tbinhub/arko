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

    it("aligns an edge anchor to a neighboring center", () => {
        const dragged: AlignmentNode = {
            id: "dragged",
            position: { x: 255, y: 360 },
            width: 120,
            height: 72,
        };

        const alignment = getNodeAlignment(dragged, [dragged, reference], 6);
        expect(alignment?.position.x).toBe(260);
        expect(alignment?.vertical.map(({ coordinate }) => coordinate)).toEqual([260, 320]);
        expect(alignment?.horizontal).toEqual([]);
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
});
