import { describe, expect, it } from "vitest";
import type { DiagramEdge, DiagramNode } from "@/features/diagram/model/types";
import { findQuickAddSlot } from "./quick-add";

function box(id: string, x: number, y: number, width = 100, height = 80): DiagramNode {
    return {
        id,
        type: "shape",
        position: { x, y },
        width,
        height,
        data: {},
    } as unknown as DiagramNode;
}

describe("quick add slot", () => {
    it("puts the new node straight out from the side", () => {
        const slot = findQuickAddSlot([box("a", 0, 0)], "a", "right");

        expect(slot?.position).toEqual({ x: 240, y: 0 });
        expect(slot).toMatchObject({ width: 100, height: 80 });
    });

    it("uses the next free place when the spot is taken", () => {
        const nodes = [box("a", 0, 0), box("b", 240, 0)];
        const slot = findQuickAddSlot(nodes, "a", "right");

        expect(slot?.position.x).toBe(240);
        expect(slot?.position.y).toBe(120);
    });

    it("goes above and below for the top and bottom sides", () => {
        const nodes = [box("a", 0, 0)];

        expect(findQuickAddSlot(nodes, "a", "bottom")?.position).toEqual({ x: 0, y: 220 });
        expect(findQuickAddSlot(nodes, "a", "top")?.position).toEqual({ x: 0, y: -220 });
        expect(findQuickAddSlot(nodes, "a", "left")?.position).toEqual({ x: -240, y: 0 });
    });

    it("returns nothing for an unknown node", () => {
        expect(findQuickAddSlot([], "missing", "right")).toBeNull();
    });

    it("centres a row of nodes on the one they grow from", () => {
        const nodes = [box("a", 0, 100), box("b", 240, 100), box("c", 240, 220)];
        const edges = ["b", "c"].map((target) => ({
            id: target,
            source: "a",
            target,
            sourceHandle: "right",
        })) as DiagramEdge[];

        const slot = findQuickAddSlot(nodes, "a", "right", edges);

        // Three 80 high nodes with 40 between them are centred on the middle of the source
        expect(slot?.position).toEqual({ x: 240, y: 220 });
        expect(slot?.moves).toEqual([
            { id: "b", position: { x: 240, y: -20 } },
            { id: "c", position: { x: 240, y: 100 } },
        ]);
    });

    it("reads the size of nodes that were only measured and joins their row", () => {
        const measured = (id: string, x: number, y: number, width: number, height: number) =>
            ({
                id,
                type: "shape",
                position: { x, y },
                measured: { width, height },
                data: {},
            }) as unknown as DiagramNode;
        const nodes = [measured("a", 0, 0, 200, 200), measured("b", 340, 0, 200, 140)];
        const edges = [
            { id: "e", source: "a", target: "b", sourceHandle: "right" },
        ] as DiagramEdge[];

        const slot = findQuickAddSlot(nodes, "a", "right", edges);

        // The new node lines up with b and sits below it once b moves up
        expect(slot?.position.x).toBe(340);
        expect(slot?.position.y).toBe(90);
        expect(slot?.moves).toEqual([{ id: "b", position: { x: 340, y: -90 } }]);
    });
});
