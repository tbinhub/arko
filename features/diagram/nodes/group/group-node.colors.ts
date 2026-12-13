export const groupColors = [
    "gray",
    "red",
    "orange",
    "amber",
    "lime",
    "green",
    "teal",
    "cyan",
    "blue",
    "indigo",
    "violet",
    "fuchsia",
    "pink",
    "rose",
] as const;
export type GroupColor = (typeof groupColors)[number];
export const DEFAULT_GROUP_COLOR: GroupColor = "gray";

// Full class strings so Tailwind can see them.
export const groupColorStyles: Record<
    GroupColor,
    { swatch: string; border: string; fill: string; label: string; ring: string }
> = {
    gray: {
        ring: "shadow-[0_0_12px_0] shadow-slate-500/30 dark:shadow-slate-400/30",
        swatch: "bg-slate-400",
        border: "border-slate-300/90 dark:border-slate-600",
        fill: "bg-slate-100/50 dark:bg-slate-900/30",
        label: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
    },
    blue: {
        ring: "shadow-[0_0_12px_0] shadow-blue-500/30 dark:shadow-blue-400/30",
        swatch: "bg-blue-500",
        border: "border-blue-300/90 dark:border-blue-700",
        fill: "bg-blue-100/45 dark:bg-blue-950/30",
        label: "bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-300",
    },
    green: {
        ring: "shadow-[0_0_12px_0] shadow-emerald-500/30 dark:shadow-emerald-400/30",
        swatch: "bg-emerald-500",
        border: "border-emerald-300/90 dark:border-emerald-700",
        fill: "bg-emerald-100/45 dark:bg-emerald-950/30",
        label: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300",
    },
    amber: {
        ring: "shadow-[0_0_12px_0] shadow-amber-500/30 dark:shadow-amber-400/30",
        swatch: "bg-amber-500",
        border: "border-amber-300/90 dark:border-amber-700",
        fill: "bg-amber-100/45 dark:bg-amber-950/30",
        label: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    },
    red: {
        ring: "shadow-[0_0_12px_0] shadow-red-500/30 dark:shadow-red-400/30",
        swatch: "bg-red-500",
        border: "border-red-300/90 dark:border-red-700",
        fill: "bg-red-100/45 dark:bg-red-950/30",
        label: "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300",
    },
    violet: {
        ring: "shadow-[0_0_12px_0] shadow-violet-500/30 dark:shadow-violet-400/30",
        swatch: "bg-violet-500",
        border: "border-violet-300/90 dark:border-violet-700",
        fill: "bg-violet-100/45 dark:bg-violet-950/30",
        label: "bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300",
    },
    pink: {
        ring: "shadow-[0_0_12px_0] shadow-pink-500/30 dark:shadow-pink-400/30",
        swatch: "bg-pink-500",
        border: "border-pink-300/90 dark:border-pink-700",
        fill: "bg-pink-100/45 dark:bg-pink-950/30",
        label: "bg-pink-100 text-pink-600 dark:bg-pink-950 dark:text-pink-300",
    },
    orange: {
        ring: "shadow-[0_0_12px_0] shadow-orange-500/30 dark:shadow-orange-400/30",
        swatch: "bg-orange-500",
        border: "border-orange-300/90 dark:border-orange-700",
        fill: "bg-orange-100/45 dark:bg-orange-950/30",
        label: "bg-orange-100 text-orange-600 dark:bg-orange-950 dark:text-orange-300",
    },
    lime: {
        ring: "shadow-[0_0_12px_0] shadow-lime-500/30 dark:shadow-lime-400/30",
        swatch: "bg-lime-500",
        border: "border-lime-300/90 dark:border-lime-700",
        fill: "bg-lime-100/45 dark:bg-lime-950/30",
        label: "bg-lime-100 text-lime-600 dark:bg-lime-950 dark:text-lime-300",
    },
    teal: {
        ring: "shadow-[0_0_12px_0] shadow-teal-500/30 dark:shadow-teal-400/30",
        swatch: "bg-teal-500",
        border: "border-teal-300/90 dark:border-teal-700",
        fill: "bg-teal-100/45 dark:bg-teal-950/30",
        label: "bg-teal-100 text-teal-600 dark:bg-teal-950 dark:text-teal-300",
    },
    cyan: {
        ring: "shadow-[0_0_12px_0] shadow-cyan-500/30 dark:shadow-cyan-400/30",
        swatch: "bg-cyan-500",
        border: "border-cyan-300/90 dark:border-cyan-700",
        fill: "bg-cyan-100/45 dark:bg-cyan-950/30",
        label: "bg-cyan-100 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-300",
    },
    indigo: {
        ring: "shadow-[0_0_12px_0] shadow-indigo-500/30 dark:shadow-indigo-400/30",
        swatch: "bg-indigo-500",
        border: "border-indigo-300/90 dark:border-indigo-700",
        fill: "bg-indigo-100/45 dark:bg-indigo-950/30",
        label: "bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300",
    },
    fuchsia: {
        ring: "shadow-[0_0_12px_0] shadow-fuchsia-500/30 dark:shadow-fuchsia-400/30",
        swatch: "bg-fuchsia-500",
        border: "border-fuchsia-300/90 dark:border-fuchsia-700",
        fill: "bg-fuchsia-100/45 dark:bg-fuchsia-950/30",
        label: "bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950 dark:text-fuchsia-300",
    },
    rose: {
        ring: "shadow-[0_0_12px_0] shadow-rose-500/30 dark:shadow-rose-400/30",
        swatch: "bg-rose-500",
        border: "border-rose-300/90 dark:border-rose-700",
        fill: "bg-rose-100/45 dark:bg-rose-950/30",
        label: "bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300",
    },
};
