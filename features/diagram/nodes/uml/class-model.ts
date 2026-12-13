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

export function moveRow<T>(rows: T[], from: number, to: number) {
    if (from === to || from < 0 || from >= rows.length || to < 0 || to >= rows.length) return rows;
    const next = rows.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
}

/**
 * The UML keyword shown above a class name, in guillemets. A plain class has none; an abstract
 * class is told apart by its italic name, so it needs none either.
 */
export function classStereotype(kind: UmlClass["kind"]) {
    return kind === "interface" ? "«interface»" : kind === "enumeration" ? "«enumeration»" : null;
}

const visibilities = ["+", "-", "#", "~"] as const;
const MEMBER_SIGNATURE_MAX_LENGTH = 160;
/** Longest line the inline editor takes: a visibility, both keywords and the signature. */
export const MEMBER_INPUT_MAX_LENGTH = MEMBER_SIGNATURE_MAX_LENGTH + 20;

/**
 * Reads a member typed in one line, as in PlantUML or Mermaid: an optional visibility symbol,
 * then the static / abstract keywords, then the signature. "- static count: int" is a private
 * static field. Without a symbol the member keeps the given visibility. Returns null when no
 * signature is left.
 */
export function parseMemberInput(
    text: string,
    kind: MemberKind,
    fallbackVisibility: Member["visibility"],
): Member | null {
    let rest = text.trim();
    if (kind === "value") {
        const signature = rest.slice(0, MEMBER_SIGNATURE_MAX_LENGTH);
        return signature ? { visibility: "+", signature } : null;
    }
    let visibility = fallbackVisibility;
    const symbol = visibilities.find((item) => rest.startsWith(item));
    if (symbol) {
        visibility = symbol;
        rest = rest.slice(1).trim();
    }
    const member: Member = { visibility, signature: "" };
    for (let match; (match = /^(static|abstract)\s+/i.exec(rest));) {
        const keyword = match[1].toLowerCase();
        if (keyword === "static") member.static = true;
        // Only operations can be abstract; a field keeps the word as written.
        else if (kind === "method") member.abstract = true;
        else break;
        rest = rest.slice(match[0].length);
    }
    member.signature = rest.trim().slice(0, MEMBER_SIGNATURE_MAX_LENGTH);
    return member.signature ? member : null;
}

/** The one-line form of a member, read back by `parseMemberInput`. */
export function formatMemberInput(member: Member, kind: MemberKind) {
    if (kind === "value") return member.signature;
    return [
        member.visibility,
        member.static && "static",
        member.abstract && "abstract",
        member.signature,
    ]
        .filter(Boolean)
        .join(" ");
}

export function classHeight(data: UmlClass) {
    const extra = classStereotype(data.kind) ? 20 : 0;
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
            width = Math.max(width, (key === "values" ? 100 : 124) + row.signature.length * 8);
        }
    }
    return Math.min(width, 640);
}
