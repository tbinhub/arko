import { z } from "zod";
import { hexColorSchema } from "../component/component-node.schema";
import {
    componentBorderStyles,
    componentBorderWidths,
    componentColorPresets,
} from "../component/component-node.types";
import {
    SHAPE_TEXT_MAX_LENGTH,
    shapeFontSizes,
    shapeKinds,
    shapeTextAlignments,
} from "./shape-node.constants";

export const shapeNodeDataSchema = z.object({
    kind: z.enum(shapeKinds).catch("rectangle"),
    text: z.string().max(SHAPE_TEXT_MAX_LENGTH).catch(""),
    fontSize: z.enum(shapeFontSizes).catch("md"),
    align: z.enum(shapeTextAlignments).catch("center"),
    bold: z.boolean().catch(false),
    locked: z.boolean().catch(false),
    preset: z.enum(componentColorPresets).catch("default"),
    backgroundColor: hexColorSchema.catch(null),
    backgroundTransparent: z.boolean().catch(false),
    borderColor: hexColorSchema.catch(null),
    borderStyle: z.enum(componentBorderStyles).catch("solid"),
    borderWidth: z
        .union([
            z.literal(componentBorderWidths[0]),
            z.literal(componentBorderWidths[1]),
            z.literal(componentBorderWidths[2]),
        ])
        .catch(2),
    shadow: z.boolean().catch(false),
    textColor: hexColorSchema.catch(null),
});

export const shapeNodeSchema = z.object({
    id: z.string().min(1),
    type: z.literal("shape"),
    position: z.object({ x: z.number(), y: z.number() }),
    width: z.number().positive(),
    height: z.number().positive(),
    parentId: z.string().min(1).optional(),
    data: shapeNodeDataSchema,
});
