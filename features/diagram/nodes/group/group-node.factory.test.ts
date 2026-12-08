import { describe, expect, it } from "vitest";
import { createGroupNode, normalizeGroupNode } from "./group-node.factory";

describe("group node factory", () => {
    it("creates a persistent group node", () => {
        expect(
            createGroupNode({ position: { x: 40, y: 56 }, width: 480, height: 320 }),
        ).toMatchObject({
            type: "group",
            position: { x: 40, y: 56 },
            width: 480,
            height: 320,
            data: { title: "Group" },
        });
    });

    it("restores nested group relationships", () => {
        const node = createGroupNode({
            position: { x: 32, y: 48 },
            width: 320,
            height: 240,
            parentId: "parent-group",
        });

        expect(normalizeGroupNode({ ...node, selected: true })).toMatchObject({
            parentId: "parent-group",
        });
    });
});
