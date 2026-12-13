import type { ConnectionMarker } from "./connection-edge.types";

export const crowFootMarkers = [
    "crow-one",
    "crow-zero-one",
    "crow-many",
    "crow-zero-many",
] as const satisfies readonly ConnectionMarker[];
export type CrowFootMarker = (typeof crowFootMarkers)[number];

export function isCrowFootMarker(marker: ConnectionMarker): marker is CrowFootMarker {
    return (crowFootMarkers as readonly ConnectionMarker[]).includes(marker);
}

/** Crow's foot drawing size: the line comes in from the left and meets the table at x = 24. */
export const CROW_FOOT_WIDTH = 24;
export const CROW_FOOT_HEIGHT = 16;

/**
 * Crow's foot (Information Engineering) cardinality, drawn as it sits at the end of a line:
 * a bar means "one", a ring means "zero" (optional) and the three prongs mean "many".
 */
export function CrowFootShape({ marker, color }: { marker: CrowFootMarker; color: string }) {
    const many = marker === "crow-many" || marker === "crow-zero-many";
    const optional = marker === "crow-zero-one" || marker === "crow-zero-many";
    const stroke = { stroke: color, strokeWidth: 1.5, strokeLinecap: "round" } as const;

    return (
        <>
            {many ? <path d="M14 8L24 2M14 8L24 14M14 8H24" fill="none" {...stroke} /> : null}
            {/* "Exactly one" is two bars; otherwise one bar marks the minimum of one. */}
            {marker === "crow-one" ? <path d="M13 3V13M18 3V13" fill="none" {...stroke} /> : null}
            {marker === "crow-zero-one" ? <path d="M18 3V13" fill="none" {...stroke} /> : null}
            {marker === "crow-many" ? <path d="M10 3V13" fill="none" {...stroke} /> : null}
            {optional ? (
                <circle
                    cx={many ? 8 : 9}
                    cy="8"
                    r="3.5"
                    fill="var(--background)"
                    stroke={color}
                    strokeWidth="1.5"
                />
            ) : null}
        </>
    );
}
