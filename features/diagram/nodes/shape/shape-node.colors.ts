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
    orange: {
        border: "border-orange-200 dark:border-orange-800",
        background: "bg-orange-50 dark:bg-orange-950/55",
        fill: "fill-orange-50 dark:fill-orange-950/55",
        stroke: "stroke-orange-200 dark:stroke-orange-800",
        text: "text-orange-950 dark:text-orange-50",
    },
    lime: {
        border: "border-lime-200 dark:border-lime-800",
        background: "bg-lime-50 dark:bg-lime-950/55",
        fill: "fill-lime-50 dark:fill-lime-950/55",
        stroke: "stroke-lime-200 dark:stroke-lime-800",
        text: "text-lime-950 dark:text-lime-50",
    },
    teal: {
        border: "border-teal-200 dark:border-teal-800",
        background: "bg-teal-50 dark:bg-teal-950/55",
        fill: "fill-teal-50 dark:fill-teal-950/55",
        stroke: "stroke-teal-200 dark:stroke-teal-800",
        text: "text-teal-950 dark:text-teal-50",
    },
    cyan: {
        border: "border-cyan-200 dark:border-cyan-800",
        background: "bg-cyan-50 dark:bg-cyan-950/55",
        fill: "fill-cyan-50 dark:fill-cyan-950/55",
        stroke: "stroke-cyan-200 dark:stroke-cyan-800",
        text: "text-cyan-950 dark:text-cyan-50",
    },
    indigo: {
        border: "border-indigo-200 dark:border-indigo-800",
        background: "bg-indigo-50 dark:bg-indigo-950/55",
        fill: "fill-indigo-50 dark:fill-indigo-950/55",
        stroke: "stroke-indigo-200 dark:stroke-indigo-800",
        text: "text-indigo-950 dark:text-indigo-50",
    },
    pink: {
        border: "border-pink-200 dark:border-pink-800",
        background: "bg-pink-50 dark:bg-pink-950/55",
        fill: "fill-pink-50 dark:fill-pink-950/55",
        stroke: "stroke-pink-200 dark:stroke-pink-800",
        text: "text-pink-950 dark:text-pink-50",
    },
    fuchsia: {
        border: "border-fuchsia-200 dark:border-fuchsia-800",
        background: "bg-fuchsia-50 dark:bg-fuchsia-950/55",
        fill: "fill-fuchsia-50 dark:fill-fuchsia-950/55",
        stroke: "stroke-fuchsia-200 dark:stroke-fuchsia-800",
        text: "text-fuchsia-950 dark:text-fuchsia-50",
    },
};
