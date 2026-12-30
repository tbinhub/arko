import { describe, expect, it } from "vitest";

import {
    componentIconGroups,
    getComponentIconLabel,
    isBrandedComponentIconName,
    isComponentIconName,
} from "./component-icon-names";
import { createComponentNode, normalizeComponentNode } from "./component-node.factory";

const brandGroupIds = ["ai-tools", "data-tools", "ops-tools", "dev"];

describe("brand icon groups", () => {
    it("registers every brand group with curated labels", () => {
        for (const id of brandGroupIds) {
            const group = componentIconGroups.find((item) => item.id === id);

            expect(group?.names.length).toBeGreaterThan(10);
            for (const name of group?.names ?? []) {
                expect(isBrandedComponentIconName(name)).toBe(true);
                expect(getComponentIconLabel(name)).not.toMatch(/-/);
            }
        }
    });

    it("opens a saved node whose Azure icon is gone", () => {
        const saved = createComponentNode({ x: 0, y: 0 }, { title: "Store" });
        const node = normalizeComponentNode({
            ...saved,
            data: { ...saved.data, icon: "azure:cosmos-db" },
        });

        expect(isComponentIconName("azure:cosmos-db")).toBe(false);
        expect(node?.data.title).toBe("Store");
        expect(node?.data.icon).toBe("box");
    });
});
