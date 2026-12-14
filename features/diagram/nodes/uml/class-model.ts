import { z } from "zod";
import { parseSignature, type Signature } from "./signature";
export const fieldModifiers = ["constant"] as const;
export const methodModifiers = ["final", "async", "virtual", "override"] as const;
const modifiers = [...fieldModifiers, ...methodModifiers, "readonly", "const"] as const;

function fieldModifier(value: (typeof modifiers)[number]) {
    return value === "readonly" || value === "final" || value === "const" ? "constant" : value;
}

export const classKinds = ["class", "abstract", "interface", "enumeration"] as const;
export const classKindLabels = {
    class: "Class",
    abstract: "Abstract",
    interface: "Interface",
    enumeration: "Enum",
} as const;
const signature = z.string().trim().min(1).max(512);
const memberSchema = z.object({
    id: z.string().min(1).optional(),
    modifiers: z.array(z.enum(modifiers)).optional(),
    static: z.boolean().optional(),
    abstract: z.boolean().optional(),
    visibility: z.enum(["+", "-", "#", "~"]),
    signature,
});
// Keep old diagrams readable. Rebuild derived structure after inline edits.
function members(section: "fields" | "methods") {
    return z.array(memberSchema).transform((rows): Member[] =>
        rows.map((row, i) => ({
            ...row,
            ...(section === "fields" && row.modifiers
                ? { modifiers: [...new Set(row.modifiers.map(fieldModifier))] }
                : {}),
            id: row.id ?? section + "-" + i,
            structure: parseSignature(row.signature, section === "methods"),
        })),
    );
}
export const umlClassSchema = z.object({
    genericParameters: z.array(z.string()).optional(),
    stereotype: z.string().optional(),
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
    fields: members("fields"),
    methods: members("methods"),
});
export type UmlClass = z.infer<typeof umlClassSchema>;
export type Member = z.infer<typeof memberSchema> & { structure?: Signature };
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

/** The keyword shown above a class name, such as <<abstract>>. A plain class has none. */
export function classStereotype(kind: UmlClass["kind"], custom?: string) {
    const labels = [
        kind && kind !== "class" ? classKindLabels[kind].toLowerCase() : "",
        custom
            ?.trim()
            .replace(/^<<|>>$/g, "")
            .trim(),
    ].filter(Boolean);
    return labels.length ? "<<" + [...new Set(labels)].join(", ") + ">>" : null;
}

/** A member as shown in its row: the static / abstract keywords written out, then the signature. */
export function formatMember(member: Member) {
    return [
        member.static && "static",
        member.abstract && "abstract",
        ...(member.modifiers ?? []),
        member.signature,
    ]
        .filter(Boolean)
        .join(" ");
}

/** The visibility symbols in UML order, with the word each stands for. */
export const memberVisibilities = [
    { symbol: "+", label: "public" },
    { symbol: "-", label: "private" },
    { symbol: "#", label: "protected" },
    { symbol: "~", label: "package" },
] as const;
const visibilityWords = /^(public|private|protected|package)(\s+|$)/i;
const MEMBER_SIGNATURE_MAX_LENGTH = 512;
/** Allow room for visibility and modifiers in addition to the signature. */
export const MEMBER_INPUT_MAX_LENGTH = MEMBER_SIGNATURE_MAX_LENGTH + 80;

/**
 * Reads a member typed in one line, as in PlantUML or Mermaid: an optional visibility symbol,
 * then the static / abstract keywords, then the signature. "- static count: int" is a private
 * static field; "private static count: int" reads the same. Without a symbol or a word the
 * member keeps the given visibility. Returns null when no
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
    const symbol = memberVisibilities.find((item) => rest.startsWith(item.symbol));
    const word = visibilityWords.exec(rest);
    if (symbol) {
        visibility = symbol.symbol;
        rest = rest.slice(1).trim();
    } else if (word) {
        // The keyword spelled out, as in Java or TypeScript, reads as its symbol.
        const label = word[1].toLowerCase();
        visibility = memberVisibilities.find((item) => item.label === label)!.symbol;
        rest = rest.slice(word[0].length);
    }
    const member: Member = { visibility, signature: "" };
    for (
        let match;
        (match = /^(static|abstract|readonly|final|const|constant|async|virtual|override)\s+/i.exec(
            rest,
        ));
    ) {
        const keyword = match[1].toLowerCase();
        if (keyword === "static") member.static = true;
        // Only operations can be abstract; a field keeps the word as written.
        else if (keyword !== "abstract") {
            const mod = modifiers.find((m) => m === keyword);
            if (mod) {
                const value = kind === "field" ? fieldModifier(mod) : mod;
                if (!member.modifiers?.includes(value))
                    member.modifiers = [...(member.modifiers ?? []), value];
            }
        } else if (kind === "method") member.abstract = true;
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
        ...(member.modifiers ?? []),
        member.signature,
    ]
        .filter(Boolean)
        .join(" ");
}

export function classHeight(data: UmlClass) {
    const extra = classStereotype(data.kind, data.stereotype) ? 20 : 0;
    if (data.collapsedFromHeight !== undefined) return 54 + extra;
    return classSections(data).reduce(
        (height, { key }) =>
            height + 41 + (data.collapsedSections?.[key] ? 0 : 28 * (data[key]?.length ?? 0)),
        54 + extra,
    );
}

export function classTitle(title: string, data?: UmlClass) {
    return data?.genericParameters?.length
        ? title + "<" + data.genericParameters.join(", ") + ">"
        : title;
}
export function classWidth(data: UmlClass, title = "") {
    let width = Math.max(
        240,
        88 + classTitle(title, data).length * 10,
        88 + (classStereotype(data.kind, data.stereotype)?.length ?? 0) * 8,
    );
    for (const { key } of classSections(data)) {
        if (data.collapsedSections?.[key]) continue;
        for (const row of getRows(data, key)) {
            width = Math.max(width, (key === "values" ? 94 : 118) + formatMember(row).length * 7.5);
        }
    }
    // Keep the centre on whole pixels when a template positions a class by its midpoint.
    return Math.min(Math.ceil(width / 2) * 2, 640);
}
