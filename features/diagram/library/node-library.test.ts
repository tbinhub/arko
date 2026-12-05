import { describe, expect, it } from "vitest";
import { findNodeLibraryItem, nodeLibraryGroups } from "./node-library";

describe("node library", () => {
    it("provides 21 service architecture components", () => {
        const serviceGroup = nodeLibraryGroups.find((group) => group.id === "service");

        expect(serviceGroup?.label).toBe("Service");
        expect(serviceGroup?.items).toHaveLength(21);
    });

    it("keeps the service group first", () => {
        expect(nodeLibraryGroups[0]?.id).toBe("service");
    });

    it("creates nodes with independent empty metadata", () => {
        for (const item of nodeLibraryGroups.flatMap((group) => group.items)) {
            const data = item.createData();

            expect(data.title).toBe(item.label);
            expect(data.description).toBe("");
            expect(data.layout).toBe("vertical");
        }
    });

    it("uses unique ids and resolves every item by id", () => {
        const items = nodeLibraryGroups.flatMap((group) => group.items);
        const ids = items.map((item) => item.id);

        expect(new Set(ids).size).toBe(ids.length);
        for (const item of items) {
            expect(findNodeLibraryItem(item.id)).toBe(item);
        }
    });
});
