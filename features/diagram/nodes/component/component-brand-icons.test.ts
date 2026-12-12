import { describe, expect, it } from "vitest";

import {
    componentIconGroups,
    getComponentIconLabel,
    isBrandedComponentIconName,
} from "./component-node-icons";

const brandGroupIds = ["ai-tools", "data-tools", "ops-tools", "dev", "azure"];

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
});
