import { describe, expect, it } from "vitest";
import { createComponentNodeData } from "./component-node.factory";
import { getComponentNodeAppearance } from "./component-node-appearance";

describe("component node appearance", () => {
    it("keeps icon surface controls for system icons", () => {
        const appearance = getComponentNodeAppearance(
            createComponentNodeData({
                icon: "box",
                appearance: {
                    iconColor: "#111827",
                    iconBackgroundColor: "#e5e7eb",
                    iconBackgroundTransparent: false,
                },
            }),
        );

        expect(appearance.iconStyle.color).toBe("#111827");
        expect(appearance.iconStyle.backgroundColor).toBe("#e5e7eb");
        expect(appearance.iconGlyphClassName).toBe("size-5");
    });

    it.each(["aws:ec2", "gcp:cloud-run", "k8s:deployment"] as const)(
        "always preserves the branded artwork and transparent surface for %s",
        (icon) => {
            const appearance = getComponentNodeAppearance(
                createComponentNodeData({
                    icon,
                    appearance: {
                        iconColor: "#ff0000",
                        iconBackgroundColor: "#00ff00",
                        iconBackgroundTransparent: false,
                    },
                }),
            );

            expect(appearance.iconStyle.color).toBeUndefined();
            expect(appearance.iconStyle.backgroundColor).toBe("transparent");
            expect(appearance.iconGlyphClassName).toBe("size-10");
        },
    );
});
