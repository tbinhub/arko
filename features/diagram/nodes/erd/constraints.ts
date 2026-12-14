import { z } from "zod";
export const generationModes = [
    "none",
    "identity",
    "auto-increment",
    "sequence",
    "generated",
] as const;
export const actions = ["No action", "Restrict", "Cascade", "Set null", "Set default"] as const;
const indexKinds = ["Index", "Unique index", "Unique constraint"] as const;
export const indexSchema = z.object({
    id: z.string(),
    name: z.string(),
    kind: z.enum(indexKinds),
    parts: z.array(
        z.object({
            column: z.string(),
            expression: z.string().optional(),
            direction: z.enum(["ASC", "DESC"]),
        }),
    ),
    condition: z.string().optional(),
});
// Preserve checks stored in earlier diagrams during import and save.
export const checkSchema = z.object({
    id: z.string(),
    name: z.string(),
    expression: z.string(),
    column: z.string().optional(),
});
export const foreignKeySchema = z.object({
    name: z.string().optional(),
    owner: z.enum(["source", "target"]),
    onDelete: z.enum(actions).optional(),
    onUpdate: z.enum(actions).optional(),
    automatic: z.boolean(),
    pairs: z.array(z.object({ source: z.string(), target: z.string() })),
});
export type ForeignKey = z.infer<typeof foreignKeySchema>;
export type TableIndex = z.infer<typeof indexSchema>;
