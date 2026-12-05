import type { ConnectionColorPreset } from "./connection-edge.types";

export const connectionPresetSwatches: Record<ConnectionColorPreset, string> = {
    default: "bg-foreground",
    blue: "bg-blue-500",
    green: "bg-emerald-500",
    amber: "bg-amber-500",
    red: "bg-red-500",
    violet: "bg-violet-500",
    slate: "bg-slate-500",
};

export const connectionPresetColorValues = {
    default: {
        labelColor: "#18181b",
        lineColor: "#71717a",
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
} as const satisfies Record<
    ConnectionColorPreset,
    {
        labelColor: string;
        lineColor: string;
        animationColor: string;
        animationBackgroundColor: string;
    }
>;
