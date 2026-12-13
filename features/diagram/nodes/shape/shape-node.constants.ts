export const SHAPE_NODE_TYPE = "shape" as const;
export const ARKO_SHAPE_DRAG_TYPE = "application/x-arko-shape";
export const SHAPE_TEXT_MAX_LENGTH = 500;
export const SHAPE_MINIMUM_WIDTH = 48;
export const SHAPE_MINIMUM_HEIGHT = 32;

export const shapeKinds = [
    "text",
    "rectangle",
    "rounded",
    "ellipse",
    "diamond",
    "triangle",
    "hexagon",
] as const;
export type ShapeKind = (typeof shapeKinds)[number];

export const shapeFontSizes = ["sm", "md", "lg", "xl"] as const;
export type ShapeFontSize = (typeof shapeFontSizes)[number];

export const shapeTextAlignments = ["left", "center", "right"] as const;
export type ShapeTextAlignment = (typeof shapeTextAlignments)[number];

export const shapeKindDefinitions: Record<
    ShapeKind,
    { label: string; width: number; height: number; fontSize: ShapeFontSize }
> = {
    text: { label: "Text", width: 192, height: 48, fontSize: "lg" },
    rectangle: { label: "Rectangle", width: 192, height: 112, fontSize: "md" },
    rounded: { label: "Rounded", width: 192, height: 112, fontSize: "md" },
    ellipse: { label: "Ellipse", width: 192, height: 112, fontSize: "md" },
    diamond: { label: "Diamond", width: 192, height: 128, fontSize: "md" },
    triangle: { label: "Triangle", width: 160, height: 128, fontSize: "md" },
    hexagon: { label: "Hexagon", width: 192, height: 112, fontSize: "md" },
};
