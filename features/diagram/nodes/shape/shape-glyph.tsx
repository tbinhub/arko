import type { ShapeKind } from "./shape-node.constants";

/** Small outline icon of a shape, for the library and the inspector. */
export function ShapeGlyph({ kind, className }: { kind: ShapeKind; className?: string }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinejoin="round"
            strokeLinecap="round"
            className={className}
        >
            {kind === "text" ? (
                <>
                    <path d="M5 6V5h14v1" />
                    <path d="M12 5v14" />
                    <path d="M9.5 19h5" />
                </>
            ) : kind === "rectangle" ? (
                <rect x="3.5" y="6" width="17" height="12" rx="3.5" />
            ) : kind === "ellipse" ? (
                <circle cx="12" cy="12" r="8" />
            ) : kind === "database" || kind === "queue" ? (
                <g transform={kind === "queue" ? "rotate(-90 12 12)" : undefined}>
                    <ellipse cx="12" cy="6" rx="7" ry="3" />
                    <path d="M5 6v12a7 3 0 0 0 14 0V6" />
                </g>
            ) : kind === "diamond" ? (
                <path d="M12 3.5 20.5 12 12 20.5 3.5 12z" />
            ) : (
                <path d="M7.5 5h9l4.5 7-4.5 7h-9L3 12z" />
            )}
        </svg>
    );
}
