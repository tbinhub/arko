import type { ConnectionEdgeData, ConnectionMarker } from "./connection-edge.types";

type Line = ConnectionEdgeData["line"];
type Preset = {
    label: string;
    line: Pick<Line, "startMarker" | "endMarker" | "style">;
};

/** The relationships of a UML class diagram, drawn from the source class to the target. */
export const umlRelationships = {
    association: {
        label: "Association",
        line: { startMarker: "none", endMarker: "arrow", style: "solid" },
    },
    inheritance: {
        label: "Inheritance",
        line: { startMarker: "none", endMarker: "triangle-open", style: "solid" },
    },
    realization: {
        label: "Realization",
        line: { startMarker: "none", endMarker: "triangle-open", style: "dashed" },
    },
    dependency: {
        label: "Dependency",
        line: { startMarker: "none", endMarker: "arrow", style: "dashed" },
    },
    aggregation: {
        label: "Aggregation",
        line: { startMarker: "diamond-open", endMarker: "none", style: "solid" },
    },
    composition: {
        label: "Composition",
        line: { startMarker: "diamond", endMarker: "none", style: "solid" },
    },
} as const satisfies Record<string, Preset>;

/** Cardinalities of a relationship between two database tables, read from source to target. */
export const erdRelationships = {
    "one-to-one": {
        label: "One to one",
        line: { startMarker: "crow-one", endMarker: "crow-one", style: "solid" },
    },
    "one-to-many": {
        label: "One to many",
        line: { startMarker: "crow-one", endMarker: "crow-zero-many", style: "solid" },
    },
    "many-to-one": {
        label: "Many to one",
        line: { startMarker: "crow-zero-many", endMarker: "crow-one", style: "solid" },
    },
    "many-to-many": {
        label: "Many to many",
        line: { startMarker: "crow-zero-many", endMarker: "crow-zero-many", style: "solid" },
    },
} as const satisfies Record<string, Preset>;

export type RelationshipKind = "uml" | "erd";
export const CUSTOM_RELATIONSHIP = "custom";

function cardinality(marker: ConnectionMarker) {
    if (marker === "crow-one" || marker === "crow-zero-one") return "one";
    if (marker === "crow-many" || marker === "crow-zero-many") return "many";
    return null;
}

/**
 * Which named relationship a line draws, or "custom" when its ends match none. Table
 * relationships compare only how many rows each end allows, so "zero or many" and "one or many"
 * are both many.
 */
export function matchRelationship(kind: RelationshipKind, line: Line): string {
    if (kind === "erd") {
        const start = cardinality(line.startMarker);
        const end = cardinality(line.endMarker);
        return start && end ? `${start}-to-${end}` : CUSTOM_RELATIONSHIP;
    }
    const match = Object.entries(umlRelationships).find(
        ([, preset]) =>
            preset.line.startMarker === line.startMarker &&
            preset.line.endMarker === line.endMarker &&
            preset.line.style === line.style,
    );
    return match?.[0] ?? CUSTOM_RELATIONSHIP;
}

/** The line with a named relationship's ends and style; everything else stays. */
export function applyRelationship(kind: RelationshipKind, line: Line, value: string): Line {
    const presets: Record<string, Preset> = kind === "erd" ? erdRelationships : umlRelationships;
    const preset = presets[value];
    return preset ? { ...line, ...preset.line } : line;
}

export function relationshipOptions(kind: RelationshipKind) {
    const presets: Record<string, Preset> = kind === "erd" ? erdRelationships : umlRelationships;
    return [
        ...Object.entries(presets).map(([value, preset]) => ({ value, label: preset.label })),
        { value: CUSTOM_RELATIONSHIP, label: "Custom" },
    ];
}
