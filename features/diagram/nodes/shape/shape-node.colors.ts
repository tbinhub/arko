import type { ComponentColorPreset } from "../component/component-node.types";

// The same presets as component nodes. Full class strings so Tailwind can see them: `border` and
// `background` paint HTML shapes, `fill` and `stroke` paint the SVG outlines.
export const shapePresetStyles: Record<
    ComponentColorPreset,
    { border: string; background: string; fill: string; stroke: string; text: string }
> = {
    default: {
        border: "border-border",
        background: "bg-card",
        fill: "fill-card",
        stroke: "stroke-border",
        text: "text-card-foreground",
    },
    blue: {
        border: "border-blue-200 dark:border-blue-800",
        background: "bg-blue-50 dark:bg-blue-950/55",
        fill: "fill-blue-50 dark:fill-blue-950/55",
        stroke: "stroke-blue-200 dark:stroke-blue-800",
        text: "text-blue-950 dark:text-blue-50",
    },
    green: {
        border: "border-emerald-200 dark:border-emerald-800",
        background: "bg-emerald-50 dark:bg-emerald-950/55",
        fill: "fill-emerald-50 dark:fill-emerald-950/55",
        stroke: "stroke-emerald-200 dark:stroke-emerald-800",
        text: "text-emerald-950 dark:text-emerald-50",
    },
    amber: {
        border: "border-amber-200 dark:border-amber-800",
        background: "bg-amber-50 dark:bg-amber-950/55",
        fill: "fill-amber-50 dark:fill-amber-950/55",
        stroke: "stroke-amber-200 dark:stroke-amber-800",
        text: "text-amber-950 dark:text-amber-50",
    },
    red: {
        border: "border-red-200 dark:border-red-800",
        background: "bg-red-50 dark:bg-red-950/55",
        fill: "fill-red-50 dark:fill-red-950/55",
        stroke: "stroke-red-200 dark:stroke-red-800",
        text: "text-red-950 dark:text-red-50",
    },
    violet: {
        border: "border-violet-200 dark:border-violet-800",
        background: "bg-violet-50 dark:bg-violet-950/55",
        fill: "fill-violet-50 dark:fill-violet-950/55",
        stroke: "stroke-violet-200 dark:stroke-violet-800",
        text: "text-violet-950 dark:text-violet-50",
    },
    slate: {
        border: "border-slate-300 dark:border-slate-700",
        background: "bg-slate-50 dark:bg-slate-900",
        fill: "fill-slate-50 dark:fill-slate-900",
        stroke: "stroke-slate-300 dark:stroke-slate-700",
        text: "text-slate-950 dark:text-slate-50",
    },
};
