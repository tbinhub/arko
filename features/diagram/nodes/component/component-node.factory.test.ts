import { describe, expect, it } from "vitest";
import {
    createComponentNode,
    createComponentNodeData,
    normalizeComponentNode,
    normalizeComponentNodeData,
} from "./component-node.factory";
import { DEFAULT_COMPONENT_ICON } from "./component-node.constants";

describe("component node factory", () => {
    it("creates a stable default component", () => {
        const data = createComponentNodeData();

        expect(data).toMatchObject({
            title: "Component",
            description: "",
            icon: DEFAULT_COMPONENT_ICON,
            layout: "horizontal",
            shape: "rectangle",
        });
        expect(data.appearance.iconBackgroundTransparent).toBe(false);
        expect(data.appearance.iconSize).toBe("md");
    });

    it("allows supported shape and arrangement combinations", () => {
        expect(createComponentNodeData({ layout: "vertical", shape: "rectangle" })).toMatchObject({
            layout: "vertical",
            shape: "rectangle",
        });
        expect(createComponentNodeData({ layout: "text-only", shape: "circle" })).toMatchObject({
            layout: "text-only",
            shape: "circle",
        });
        expect(createComponentNodeData({ layout: "icon-only", shape: "rectangle" })).toMatchObject({
            layout: "icon-only",
            shape: "rectangle",
        });
    });

    it("restricts the horizontal arrangement to rectangle or no frame", () => {
        expect(createComponentNodeData({ layout: "horizontal", shape: "circle" })).toMatchObject({
            layout: "horizontal",
            shape: "rectangle",
        });

        const verticalCircle = createComponentNodeData({ layout: "vertical", shape: "circle" });
        expect(normalizeComponentNodeData({ ...verticalCircle, layout: "horizontal" }).shape).toBe(
            "rectangle",
        );
    });

    it("migrates the legacy square shape to rectangle", () => {
        const data = createComponentNodeData({ layout: "vertical" });

        expect(normalizeComponentNodeData({ ...data, shape: "square" }).shape).toBe("rectangle");
    });

    it("uses the default icon when an icon is unknown", () => {
        expect(createComponentNodeData({ icon: "unknown-icon" }).icon).toBe(DEFAULT_COMPONENT_ICON);
    });

    it("accepts cloud provider icons without changing legacy Lucide icons", () => {
        expect(createComponentNodeData({ icon: "aws:ec2" }).icon).toBe("aws:ec2");
        expect(createComponentNodeData({ icon: "gcp:cloud-run" }).icon).toBe("gcp:cloud-run");
        expect(createComponentNodeData({ icon: "k8s:deployment" }).icon).toBe("k8s:deployment");
        expect(createComponentNodeData({ icon: "tabler:ai-agent" }).icon).toBe("tabler:ai-agent");
        expect(createComponentNodeData({ icon: "network" }).icon).toBe("network");
    });

    it("preserves an embedded custom icon", () => {
        const customIcon = {
            name: "Payments",
            mimeType: "image/svg+xml" as const,
            dataUrl: "data:image/svg+xml;base64,PHN2Zy8+",
        };

        expect(createComponentNodeData({ customIcon }).customIcon).toEqual(customIcon);
        expect(
            normalizeComponentNodeData({ ...createComponentNodeData(), customIcon }).customIcon,
        ).toEqual(customIcon);
    });

    it("migrates legacy shadow levels to a boolean", () => {
        const data = createComponentNodeData();

        expect(
            normalizeComponentNodeData({
                ...data,
                appearance: { ...data.appearance, shadow: "sm" },
            }).appearance.shadow,
        ).toBe(true);
        expect(
            normalizeComponentNodeData({
                ...data,
                appearance: { ...data.appearance, shadow: "none" },
            }).appearance.shadow,
        ).toBe(false);
    });

    it("adds the default icon background mode to legacy nodes", () => {
        const data = createComponentNodeData();
        const legacyAppearance: Record<string, unknown> = { ...data.appearance };
        delete legacyAppearance.iconBackgroundTransparent;

        expect(
            normalizeComponentNodeData({
                ...data,
                appearance: legacyAppearance,
            }).appearance.iconBackgroundTransparent,
        ).toBe(false);
    });

    it("adds the default icon size to legacy nodes", () => {
        const data = createComponentNodeData();
        const legacyAppearance: Record<string, unknown> = { ...data.appearance };
        delete legacyAppearance.iconSize;

        expect(
            normalizeComponentNodeData({
                ...data,
                appearance: legacyAppearance,
            }).appearance.iconSize,
        ).toBe("md");
    });

    it("limits large text inside a circle", () => {
        const data = createComponentNodeData({
            layout: "vertical",
            shape: "circle",
            appearance: { textSize: "lg" },
        });

        expect(data.appearance.textSize).toBe("md");
    });

    it("removes transient React Flow state before persistence", () => {
        const node = { ...createComponentNode({ x: 10, y: 20 }), selected: true };

        expect(normalizeComponentNode(node)).toEqual({
            id: node.id,
            type: "component",
            position: { x: 10, y: 20 },
            width: 224,
            height: 72,
            draggable: true,
            data: node.data,
        });
    });

    it("preserves resized dimensions", () => {
        const node = { ...createComponentNode({ x: 10, y: 20 }), width: 336, height: 144 };

        expect(normalizeComponentNode(node)).toMatchObject({ width: 336, height: 144 });
    });
});
