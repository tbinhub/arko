import { describe, expect, it } from "vitest";
import {
    getMinimumComponentNodeDimensions,
    getRecommendedComponentNodeDimensions,
} from "./component-node-sizing";

describe("component node sizing", () => {
    it("defines content-safe minimum dimensions for every arrangement", () => {
        expect(
            getMinimumComponentNodeDimensions({ layout: "horizontal", shape: "rectangle" }),
        ).toEqual({ width: 160, height: 72 });
        expect(
            getMinimumComponentNodeDimensions({ layout: "vertical", shape: "rectangle" }),
        ).toEqual({ width: 104, height: 120 });
        expect(
            getMinimumComponentNodeDimensions({ layout: "text-only", shape: "rectangle" }),
        ).toEqual({ width: 96, height: 72 });
        expect(
            getMinimumComponentNodeDimensions({ layout: "icon-only", shape: "rectangle" }),
        ).toEqual({ width: 48, height: 48 });
    });

    it("keeps circles square at their layout-specific recommended size", () => {
        expect(
            getRecommendedComponentNodeDimensions({ layout: "vertical", shape: "circle" }),
        ).toEqual({ width: 136, height: 136 });
        expect(
            getRecommendedComponentNodeDimensions({ layout: "icon-only", shape: "circle" }),
        ).toEqual({ width: 72, height: 72 });
    });
});
