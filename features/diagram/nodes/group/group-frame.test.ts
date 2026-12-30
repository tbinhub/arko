import { describe, expect, it } from "vitest";
import { autoLayoutDiagram } from "@/features/diagram/model/auto-layout";
import { createGroupNode, normalizeGroupNode } from "./group-node.factory";
import { fitGroupsToChildren } from "./group-selection";

const frame = createGroupNode({
    id: "f",
    position: { x: 40, y: 24 },
    width: 384,
    height: 256,
    frame: true,
    fixedSize: true,
    icon: "globe",
});

describe("frame", () => {
    it("stays while empty where a plain group goes away", () => {
        const group = createGroupNode({ position: { x: 0, y: 0 }, width: 200, height: 200 });
        expect(fitGroupsToChildren([frame, group]).map((node) => node.id)).toEqual(["f"]);
    });

    it("comes back with its icon and behind the rest", () => {
        const saved = JSON.parse(JSON.stringify({ ...frame, zIndex: undefined }));
        expect(normalizeGroupNode(saved)).toMatchObject({
            zIndex: frame.zIndex,
            data: { frame: true, icon: "globe" },
        });
    });

    it("is not moved by auto layout", () => {
        const { nodes } = autoLayoutDiagram([frame], [], "horizontal");
        expect(nodes).toEqual([frame]);
    });
});
