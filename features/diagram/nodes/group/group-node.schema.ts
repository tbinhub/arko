import { z } from "zod";
import { DEFAULT_GROUP_COLOR, groupColors } from "./group-node.colors";

export const groupNodeDataSchema = z.object({
    title: z.string().trim().min(1).max(80),
    color: z.enum(groupColors).catch(DEFAULT_GROUP_COLOR),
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
