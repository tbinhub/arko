import { dbTableSchema } from "../erd/table-model";
import { umlClassSchema } from "../uml/class-model";
import { z } from "zod";
import {
    CUSTOM_ICON_MAX_DATA_URL_LENGTH,
    customIconMimeTypes,
} from "@/features/diagram/library/custom-icon.types";
import { isComponentIconName, type ComponentIconName } from "./component-icon-names";
import {
    componentBorderStyles,
    componentBorderWidths,
    componentColorPresets,
    componentIconSizes,
    componentTextSizes,
    componentTextWeights,
    type ComponentColorValue,
} from "./component-node.types";
import {
    COMPONENT_DESCRIPTION_MAX_LENGTH,
    COMPONENT_TITLE_MAX_LENGTH,
} from "./component-node.constants";

export const hexColorSchema = z.custom<ComponentColorValue>(
    (value) =>
        value === null ||
        (typeof value === "string" && /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(value)),
    "Expected a six or eight-digit hex color",
);

export const componentIconNameSchema = z.custom<ComponentIconName>(
    (value) => typeof value === "string" && isComponentIconName(value),
    "Unsupported component icon",
);

const componentShadowSchema = z
    .union([z.boolean(), z.enum(["none", "sm", "md"])])
    .transform((value) => (typeof value === "boolean" ? value : value !== "none"));

const customIconSchema = z
    .object({
        name: z.string().trim().min(1).max(80),
        mimeType: z.enum(customIconMimeTypes),
        dataUrl: z.string().max(CUSTOM_ICON_MAX_DATA_URL_LENGTH),
    })
    .refine(({ dataUrl, mimeType }) => dataUrl.startsWith(`data:${mimeType};base64,`), {
        message: "Invalid custom icon data",
        path: ["dataUrl"],
    });

export const componentNodeAppearanceSchema = z.object({
    preset: z.enum(componentColorPresets),
    backgroundColor: hexColorSchema,
    backgroundTransparent: z.boolean().default(false),
    borderColor: hexColorSchema,
    borderStyle: z.enum(componentBorderStyles),
    borderWidth: z.union([
        z.literal(componentBorderWidths[0]),
        z.literal(componentBorderWidths[1]),
        z.literal(componentBorderWidths[2]),
    ]),
    shadow: componentShadowSchema,
    iconColor: hexColorSchema,
    iconBackgroundColor: hexColorSchema,
    iconBackgroundTransparent: z.boolean(),
    iconSize: z.enum(componentIconSizes),
    textColor: hexColorSchema,
    textSize: z.enum(componentTextSizes),
    textWeight: z.enum(componentTextWeights),
});

const componentNodeBaseSchema = z.object({
    umlClass: umlClassSchema.optional(),
    dbTable: dbTableSchema.optional(),
    title: z.string().trim().min(1).max(COMPONENT_TITLE_MAX_LENGTH),
    description: z.string().trim().max(COMPONENT_DESCRIPTION_MAX_LENGTH),
    icon: componentIconNameSchema,
    customIcon: customIconSchema.optional(),
    locked: z.boolean().default(false),
    appearance: componentNodeAppearanceSchema,
});

export const componentNodeDataSchema = componentNodeBaseSchema.extend({
    layout: z.enum(["vertical", "horizontal", "text-only", "icon-only"]),
    shape: z.enum(["rectangle", "circle", "none"]),
});

export const componentNodeSchema = z.object({
    id: z.string().min(1),
    type: z.literal("component"),
    position: z.object({ x: z.number(), y: z.number() }),
    width: z.number().positive().optional(),
    height: z.number().positive().optional(),
    parentId: z.string().min(1).optional(),
    data: componentNodeDataSchema,
});
