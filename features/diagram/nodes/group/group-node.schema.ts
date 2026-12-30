import { z } from "zod";
import { COMPONENT_DESCRIPTION_MAX_LENGTH } from "../component/component-node.constants";
import { componentIconNameSchema } from "../component/component-node.schema";
import { DEFAULT_GROUP_COLOR, groupColors } from "./group-node.colors";

export const groupNodeDataSchema = z.object({
    title: z.string().trim().min(1).max(80),
    description: z.string().trim().max(COMPONENT_DESCRIPTION_MAX_LENGTH).catch(""),
    transparent: z.boolean().catch(false),
    fixedSize: z.boolean().catch(false),
    locked: z.boolean().catch(false),
    color: z.enum(groupColors).catch(DEFAULT_GROUP_COLOR),
    icon: componentIconNameSchema.nullable().catch(null),
    frame: z.boolean().catch(false),
});

export const groupNodeSchema = z.object({
    id: z.string().min(1),
    type: z.literal("group"),
    position: z.object({ x: z.number(), y: z.number() }),
    width: z.number().positive(),
    height: z.number().positive(),
    parentId: z.string().min(1).optional(),
    data: groupNodeDataSchema,
});
