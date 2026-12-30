import type { ComponentColorPreset } from "@/features/diagram/nodes/component/component-node.types";
import { groupColorStyles } from "@/features/diagram/nodes/group/group-node.colors";

// Full class strings so Tailwind can see them
const lineColors: Record<ComponentColorPreset, string> = {
    default: "text-foreground/75",
    blue: "text-blue-600 dark:text-blue-400",
    green: "text-emerald-600 dark:text-emerald-400",
    amber: "text-amber-600 dark:text-amber-400",
    red: "text-red-600 dark:text-red-400",
    violet: "text-violet-600 dark:text-violet-400",
    slate: "text-slate-500 dark:text-slate-400",
    orange: "text-orange-600 dark:text-orange-400",
    lime: "text-lime-600 dark:text-lime-400",
    teal: "text-teal-600 dark:text-teal-400",
    cyan: "text-cyan-600 dark:text-cyan-400",
    indigo: "text-indigo-600 dark:text-indigo-400",
    pink: "text-pink-600 dark:text-pink-400",
    fuchsia: "text-fuchsia-600 dark:text-fuchsia-400",
};

export function sequencePalette(preset: ComponentColorPreset) {
    const frame = preset === "default" || preset === "slate" ? "gray" : preset;
    return { frame: groupColorStyles[frame], line: lineColors[preset] };
}
