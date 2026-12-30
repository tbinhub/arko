import type { ComponentColorPreset } from "@/features/diagram/nodes/component/component-node.types";
import type { GroupColor } from "@/features/diagram/nodes/group/group-node.colors";

// Full class strings so Tailwind can see them and each sets the color a selected thing shines in
export const selectionGlow: Record<ComponentColorPreset | GroupColor, string> = {
    default: "[--glow:var(--color-slate-500)]",
    gray: "[--glow:var(--color-slate-500)]",
    slate: "[--glow:var(--color-slate-500)]",
    blue: "[--glow:var(--color-blue-500)]",
    green: "[--glow:var(--color-emerald-500)]",
    amber: "[--glow:var(--color-amber-500)]",
    red: "[--glow:var(--color-red-500)]",
    rose: "[--glow:var(--color-rose-500)]",
    violet: "[--glow:var(--color-violet-500)]",
    orange: "[--glow:var(--color-orange-500)]",
    lime: "[--glow:var(--color-lime-500)]",
    teal: "[--glow:var(--color-teal-500)]",
    cyan: "[--glow:var(--color-cyan-500)]",
    indigo: "[--glow:var(--color-indigo-500)]",
    pink: "[--glow:var(--color-pink-500)]",
    fuchsia: "[--glow:var(--color-fuchsia-500)]",
};
