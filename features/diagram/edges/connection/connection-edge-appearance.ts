import type { ConnectionColorPreset } from "./connection-edge.types";

export const connectionPresetSwatches: Record<ConnectionColorPreset, string> = {
    default: "bg-foreground",
    blue: "bg-blue-500",
    green: "bg-emerald-500",
    amber: "bg-amber-500",
    red: "bg-red-500",
    violet: "bg-violet-500",
    slate: "bg-slate-500",
    orange: "bg-orange-500",
    lime: "bg-lime-500",
    teal: "bg-teal-500",
    cyan: "bg-cyan-500",
    indigo: "bg-indigo-500",
    pink: "bg-pink-500",
    fuchsia: "bg-fuchsia-500",
};

export const connectionPresetColorValues = {
    default: {
        labelColor: "#18181b",
        lineColor: "#3f3f46",
        animationColor: "#18181b",
        animationBackgroundColor: "#ffffff",
    },
    blue: {
        labelColor: "#1d4ed8",
        lineColor: "#3b82f6",
        animationColor: "#1d4ed8",
        animationBackgroundColor: "#dbeafe",
    },
    green: {
        labelColor: "#047857",
        lineColor: "#10b981",
        animationColor: "#047857",
        animationBackgroundColor: "#d1fae5",
    },
    amber: {
        labelColor: "#b45309",
        lineColor: "#f59e0b",
        animationColor: "#b45309",
        animationBackgroundColor: "#fef3c7",
    },
    red: {
        labelColor: "#b91c1c",
        lineColor: "#ef4444",
        animationColor: "#b91c1c",
        animationBackgroundColor: "#fee2e2",
    },
    violet: {
        labelColor: "#6d28d9",
        lineColor: "#8b5cf6",
        animationColor: "#6d28d9",
        animationBackgroundColor: "#ede9fe",
    },
    slate: {
        labelColor: "#334155",
        lineColor: "#64748b",
        animationColor: "#334155",
        animationBackgroundColor: "#e2e8f0",
    },
    orange: {
        labelColor: "#c2410c",
        lineColor: "#f97316",
        animationColor: "#c2410c",
        animationBackgroundColor: "#ffedd5",
    },
    lime: {
        labelColor: "#4d7c0f",
        lineColor: "#84cc16",
        animationColor: "#4d7c0f",
        animationBackgroundColor: "#ecfccb",
    },
    teal: {
        labelColor: "#0f766e",
        lineColor: "#14b8a6",
        animationColor: "#0f766e",
        animationBackgroundColor: "#ccfbf1",
    },
    cyan: {
        labelColor: "#0e7490",
        lineColor: "#06b6d4",
        animationColor: "#0e7490",
        animationBackgroundColor: "#cffafe",
    },
    indigo: {
        labelColor: "#4338ca",
        lineColor: "#6366f1",
        animationColor: "#4338ca",
        animationBackgroundColor: "#e0e7ff",
    },
    pink: {
        labelColor: "#be185d",
        lineColor: "#ec4899",
        animationColor: "#be185d",
        animationBackgroundColor: "#fce7f3",
    },
    fuchsia: {
        labelColor: "#a21caf",
        lineColor: "#d946ef",
        animationColor: "#a21caf",
        animationBackgroundColor: "#fae8ff",
    },
} as const satisfies Record<
    ConnectionColorPreset,
    {
        labelColor: string;
        lineColor: string;
        animationColor: string;
        animationBackgroundColor: string;
    }
>;
