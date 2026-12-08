import type { ComponentNodeAppearance } from "./component-node.types";

export const COMPONENT_NODE_TYPE = "component" as const;
export const DEFAULT_COMPONENT_ICON = "box" as const;
export const COMPONENT_TITLE_MAX_LENGTH = 80;
export const COMPONENT_DESCRIPTION_MAX_LENGTH = 240;

export const DEFAULT_COMPONENT_APPEARANCE: Readonly<ComponentNodeAppearance> = {
    preset: "default",
    backgroundColor: null,
    backgroundTransparent: false,
    borderColor: null,
    borderStyle: "solid",
    borderWidth: 1,
    shadow: false,
    iconColor: null,
    iconBackgroundColor: null,
    iconBackgroundTransparent: false,
    iconSize: "md",
    textColor: null,
    textSize: "md",
    textWeight: "medium",
};
