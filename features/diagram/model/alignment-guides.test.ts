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
});
