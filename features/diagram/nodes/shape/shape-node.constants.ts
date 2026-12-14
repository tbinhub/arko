export const SHAPE_NODE_TYPE = "shape" as const;
export const ARKO_SHAPE_DRAG_TYPE = "application/x-arko-shape";
export const SHAPE_TEXT_MAX_LENGTH = 500;
export const SHAPE_MINIMUM_WIDTH = 48;
export const SHAPE_MINIMUM_HEIGHT = 32;

// Removed kinds ("rounded", "triangle") fall back to "rectangle" when a saved file is read.
export const basicShapeKinds = ["rectangle", "ellipse", "diamond", "hexagon"] as const;
export const advancedShapeKinds = ["database", "queue"] as const;
export const shapeKinds = ["text", ...basicShapeKinds, ...advancedShapeKinds] as const;
export type ShapeKind = (typeof shapeKinds)[number];

export const shapeFontSizes = ["sm", "md", "lg", "xl"] as const;
export type ShapeFontSize = (typeof shapeFontSizes)[number];

export const shapeTextAlignments = ["left", "center", "right"] as const;
export type ShapeTextAlignment = (typeof shapeTextAlignments)[number];

export const shapeKindDefinitions: Record<
    ShapeKind,
    { label: string; width: number; height: number; fontSize: ShapeFontSize }
> = {
    text: { label: "Content", width: 192, height: 48, fontSize: "lg" },
    rectangle: { label: "Rectangle", width: 192, height: 112, fontSize: "md" },
    ellipse: { label: "Circle", width: 128, height: 128, fontSize: "md" },
    diamond: { label: "Diamond", width: 192, height: 128, fontSize: "md" },
    database: { label: "Database", width: 144, height: 160, fontSize: "md" },
    queue: { label: "Queue", width: 192, height: 112, fontSize: "md" },
    hexagon: { label: "Hexagon", width: 192, height: 112, fontSize: "md" },
};
