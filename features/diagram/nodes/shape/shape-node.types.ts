import type { Node } from "@xyflow/react";
import type {
    ComponentBorderStyle,
    ComponentBorderWidth,
    ComponentColorPreset,
    ComponentColorValue,
} from "../component/component-node.types";
import type { ShapeFontSize, ShapeKind, ShapeTextAlignment } from "./shape-node.constants";

export type ShapeNodeData = {
    kind: ShapeKind;
    text: string;
    fontSize: ShapeFontSize;
    align: ShapeTextAlignment;
    bold: boolean;
    locked: boolean;
    // Colors follow the component node: a preset, optionally overridden by custom hex values.
    preset: ComponentColorPreset;
    backgroundColor: ComponentColorValue;
    /** Leaves the inside of the shape unfilled. */
    backgroundTransparent: boolean;
    borderColor: ComponentColorValue;
    borderStyle: ComponentBorderStyle;
    borderWidth: ComponentBorderWidth;
    shadow: boolean;
    textColor: ComponentColorValue;
};

export type ShapeNode = Node<ShapeNodeData, "shape">;
