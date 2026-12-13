import { z } from "zod";

export const classKinds = ["class", "abstract", "interface", "enumeration"] as const;
export const classKindLabels = {
    class: "Class",
    abstract: "Abstract",
    interface: "Interface",
    enumeration: "Enum",
} as const;
const signature = z.string().trim().min(1).max(160);
const memberSchema = z.object({
    static: z.boolean().optional(),
    abstract: z.boolean().optional(),
    visibility: z.enum(["+", "-", "#", "~"]),
    signature,
});
export const umlClassSchema = z.object({
    kind: z.enum(classKinds).optional(),
    collapsedFromHeight: z.number().positive().optional(),
    collapsedSections: z
        .object({
            fields: z.boolean().optional(),
            methods: z.boolean().optional(),
            values: z.boolean().optional(),
        })
        .optional(),
    values: z.array(signature).optional(),
    fields: z.array(memberSchema),
    methods: z.array(memberSchema),
});
export type UmlClass = z.infer<typeof umlClassSchema>;
export type Member = z.infer<typeof memberSchema>;
export const sections = [
    { key: "values", kind: "value", label: "Values" },
    { key: "fields", kind: "field", label: "Fields" },
    { key: "methods", kind: "method", label: "Methods" },
] as const;
export type SectionKey = (typeof sections)[number]["key"];
export type MemberKind = (typeof sections)[number]["kind"];
const standardSections = sections.slice(1);

export function classSections(data: UmlClass): readonly (typeof sections)[number][] {
    return data.kind === "enumeration" ? sections : standardSections;
}

export function getRows(data: UmlClass, key: SectionKey): Member[] {
    return key === "values"
        ? (data.values ?? []).map((signature) => ({ signature, visibility: "+" }))
        : data[key];
}

export function setRows(data: UmlClass, key: SectionKey, rows: Member[]): UmlClass {
    return key === "values"
        ? { ...data, values: rows.map((row) => row.signature) }
        : { ...data, [key]: rows };
}

export function moveRow(rows: Member[], from: number, to: number) {
    if (from === to || from < 0 || from >= rows.length || to < 0 || to >= rows.length) return rows;
    const next = rows.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
}

export function formatMember(member: Member) {
    return [member.static && "static", member.abstract && "abstract", member.signature]
        .filter(Boolean)
        .join(" ");
}

export function classHeight(data: UmlClass) {
    const extra = data.kind && data.kind !== "class" ? 20 : 0;
    if (data.collapsedFromHeight !== undefined) return 54 + extra;
    return classSections(data).reduce(
        (height, { key }) =>
            height + 41 + (data.collapsedSections?.[key] ? 0 : 28 * (data[key]?.length ?? 0)),
        54 + extra,
    );
}

export function classWidth(data: UmlClass, title = "") {
    let width = Math.max(280, 88 + title.length * 10);
    for (const { key } of classSections(data)) {
        if (data.collapsedSections?.[key]) continue;
        for (const row of getRows(data, key)) {
            width = Math.max(width, (key === "values" ? 100 : 124) + formatMember(row).length * 8);
        }
    }
    return Math.min(width, 640);
}
