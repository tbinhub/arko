import { describe, expect, it } from "vitest";
import { findNodeLibraryItem, nodeLibraryGroups } from "./node-library";

describe("node library", () => {
    it("provides 21 common architecture components", () => {
        const commonGroup = nodeLibraryGroups.find((group) => group.id === "common");

        expect(commonGroup?.label).toBe("Common");
        expect(commonGroup?.items).toHaveLength(21);
    });

    it("keeps the systems group first", () => {
        expect(nodeLibraryGroups[0]?.id).toBe("systems");
    });

    it("keeps library metadata aligned with created node data", () => {
        for (const item of nodeLibraryGroups.flatMap((group) => group.items)) {
            const data = item.createData();

            expect(data.title).toBe(item.label);
            expect(data.description).toBe(item.description);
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
