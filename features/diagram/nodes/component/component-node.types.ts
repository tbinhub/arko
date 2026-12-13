import type { Node } from "@xyflow/react";
import type { DbTable } from "../erd/table-model";
import type { UmlClass } from "../uml/class-model";
import type { ComponentIconName } from "./component-node-icons";
import type { CustomIconAsset } from "@/features/diagram/library/custom-icon.types";

export const componentColorPresets = [
    "default",
    "slate",
    "red",
    "orange",
    "amber",
    "lime",
    "green",
    "teal",
    "cyan",
    "blue",
    "indigo",
    "violet",
    "pink",
    "fuchsia",
] as const;
export const componentBorderStyles = ["solid", "dashed", "dotted", "none"] as const;
export const componentBorderWidths = [1, 2, 3] as const;
export const componentTextSizes = ["sm", "md", "lg"] as const;
export const componentIconSizes = ["sm", "md", "lg"] as const;
export const componentTextWeights = ["normal", "medium", "semibold", "bold"] as const;
export const componentNodeLayouts = ["vertical", "horizontal", "text-only", "icon-only"] as const;

export type ComponentColorPreset = (typeof componentColorPresets)[number];
export type ComponentBorderStyle = (typeof componentBorderStyles)[number];
export type ComponentBorderWidth = (typeof componentBorderWidths)[number];
export type ComponentTextSize = (typeof componentTextSizes)[number];
export type ComponentIconSize = (typeof componentIconSizes)[number];
export type ComponentTextWeight = (typeof componentTextWeights)[number];
export type ComponentNodeLayout = (typeof componentNodeLayouts)[number];
export type HexColor = `#${string}`;
export type ComponentColorValue = HexColor | null;
export type ComponentNodeShape = "rectangle" | "circle" | "none";

export type ComponentNodePresentation = {
    layout: ComponentNodeLayout;
    shape: ComponentNodeShape;
};

export type ComponentNodeAppearance = {
    preset: ComponentColorPreset;
    backgroundColor: ComponentColorValue;
    backgroundTransparent: boolean;
    borderColor: ComponentColorValue;
    borderStyle: ComponentBorderStyle;
    borderWidth: ComponentBorderWidth;
    shadow: boolean;
    iconColor: ComponentColorValue;
    iconBackgroundColor: ComponentColorValue;
    iconBackgroundTransparent: boolean;
    iconSize: ComponentIconSize;
    textColor: ComponentColorValue;
    textSize: ComponentTextSize;
    textWeight: ComponentTextWeight;
};

export type ComponentNodeData = {
    umlClass?: UmlClass;
    dbTable?: DbTable;
    title: string;
    description: string;
    icon: ComponentIconName;
    customIcon?: CustomIconAsset;
    locked: boolean;
    appearance: ComponentNodeAppearance;
} & ComponentNodePresentation;

export type ComponentNode = Node<ComponentNodeData, "component">;

export type CreateComponentNodeDataInput = {
    umlClass?: ComponentNodeData["umlClass"];
    dbTable?: ComponentNodeData["dbTable"];
    title?: string;
    description?: string;
    icon?: string;
    customIcon?: CustomIconAsset;
    locked?: boolean;
    layout?: ComponentNodeLayout;
    shape?: ComponentNodeShape;
    appearance?: Partial<ComponentNodeAppearance>;
};
