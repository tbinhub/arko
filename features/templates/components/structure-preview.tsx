import type { CSSProperties } from "react";
import { cn } from "cn";

const toneClasses = {
    blue: "border-blue-300/70 [--tone:var(--color-blue-500)] bg-blue-50/90",
    green: "border-emerald-300/70 [--tone:var(--color-emerald-500)] bg-emerald-50/90",
    amber: "border-amber-300/70 [--tone:var(--color-amber-500)] bg-amber-50/90",
    violet: "border-violet-300/70 [--tone:var(--color-violet-500)] bg-violet-50/90",
    slate: "border-slate-300/80 [--tone:var(--color-slate-500)] bg-slate-50/90",
} as const;

/** Where a box sits in the 520 x 280 preview, by its top-left corner and size. */
export function previewBox(x: number, y: number, width: number, height: number): CSSProperties {
    return {
        left: `${(x / 520) * 100}%`,
        top: `${(y / 280) * 100}%`,
        width: `${(width / 520) * 100}%`,
        height: `${(height / 280) * 100}%`,
    };
}

/**
 * A miniature class or table for template cards: a tinted header and rows drawn as bars, split
 * into sections. Row widths are fractions of the box, so it reads as text without any words.
 */
export function PreviewStructure({
    style,
    tone,
    sections,
    keyRows = 0,
}: {
    style: CSSProperties;
    tone: keyof typeof toneClasses;
    sections: readonly (readonly number[])[];
    /** The first rows get a key marker, as a table's key columns do. */
    keyRows?: number;
}) {
    let row = 0;
    return (
        <span
            style={style}
            className={cn(
                "absolute z-10 flex flex-col overflow-hidden rounded-lg border bg-background shadow-sm transition-shadow duration-300 group-hover:shadow-md",
                toneClasses[tone],
            )}
        >
            <span className="flex h-[22%] min-h-3 shrink-0 items-center justify-center bg-(--tone)/12">
                <span className="h-1.5 w-2/5 rounded-full bg-(--tone)/70" />
            </span>
            {sections.map((rows, index) => (
                <span
                    key={index}
                    className="flex flex-1 flex-col justify-evenly border-t border-(--tone)/20 px-[8%]"
                >
                    {rows.map((width, rowIndex) => {
                        const keyed = row++ < keyRows;
                        return (
                            <span key={rowIndex} className="flex items-center gap-1">
                                {keyed && <span className="size-1 rounded-full bg-amber-500" />}
                                <span
                                    className="h-1 rounded-full bg-(--tone)/35"
                                    style={{ width: `${width * 100}%` }}
                                />
                            </span>
                        );
                    })}
                </span>
            ))}
        </span>
    );
}

export const previewBackgroundClassName =
    "relative h-full min-h-60 overflow-hidden bg-[radial-gradient(color-mix(in_oklch,var(--border),transparent_14%)_1px,transparent_1px)] bg-size-[17px_17px]";
