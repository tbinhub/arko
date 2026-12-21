import type { CSSProperties } from "react";
import { cn } from "cn";
import { isBrandedComponentIconName } from "./component-node-icons";
import type { ComponentNodeData } from "./component-node.types";

const presetClasses = {
    default: {
        surface: "bg-card text-card-foreground",
        border: "border-border",
        icon: "bg-muted text-foreground",
    },
    blue: {
        surface: "bg-blue-50 text-blue-950 dark:bg-blue-950/55 dark:text-blue-50",
        border: "border-blue-200 dark:border-blue-800",
        icon: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200",
    },
    green: {
        surface: "bg-emerald-50 text-emerald-950 dark:bg-emerald-950/55 dark:text-emerald-50",
        border: "border-emerald-200 dark:border-emerald-800",
        icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200",
    },
    amber: {
        surface: "bg-amber-50 text-amber-950 dark:bg-amber-950/55 dark:text-amber-50",
        border: "border-amber-200 dark:border-amber-800",
        icon: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200",
    },
    red: {
        surface: "bg-red-50 text-red-950 dark:bg-red-950/55 dark:text-red-50",
        border: "border-red-200 dark:border-red-800",
        icon: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200",
    },
    violet: {
        surface: "bg-violet-50 text-violet-950 dark:bg-violet-950/55 dark:text-violet-50",
        border: "border-violet-200 dark:border-violet-800",
        icon: "bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-200",
    },
    slate: {
        surface: "bg-slate-50 text-slate-950 dark:bg-slate-900 dark:text-slate-50",
        border: "border-slate-300 dark:border-slate-700",
        icon: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
    },
    orange: {
        surface: "bg-orange-50 text-orange-950 dark:bg-orange-950/55 dark:text-orange-50",
        border: "border-orange-200 dark:border-orange-800",
        icon: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-200",
    },
    lime: {
        surface: "bg-lime-50 text-lime-950 dark:bg-lime-950/55 dark:text-lime-50",
        border: "border-lime-200 dark:border-lime-800",
        icon: "bg-lime-100 text-lime-700 dark:bg-lime-900 dark:text-lime-200",
    },
    teal: {
        surface: "bg-teal-50 text-teal-950 dark:bg-teal-950/55 dark:text-teal-50",
        border: "border-teal-200 dark:border-teal-800",
        icon: "bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-200",
    },
    cyan: {
        surface: "bg-cyan-50 text-cyan-950 dark:bg-cyan-950/55 dark:text-cyan-50",
        border: "border-cyan-200 dark:border-cyan-800",
        icon: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-200",
    },
    indigo: {
        surface: "bg-indigo-50 text-indigo-950 dark:bg-indigo-950/55 dark:text-indigo-50",
        border: "border-indigo-200 dark:border-indigo-800",
        icon: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200",
    },
    pink: {
        surface: "bg-pink-50 text-pink-950 dark:bg-pink-950/55 dark:text-pink-50",
        border: "border-pink-200 dark:border-pink-800",
        icon: "bg-pink-100 text-pink-700 dark:bg-pink-900 dark:text-pink-200",
    },
    fuchsia: {
        surface: "bg-fuchsia-50 text-fuchsia-950 dark:bg-fuchsia-950/55 dark:text-fuchsia-50",
        border: "border-fuchsia-200 dark:border-fuchsia-800",
        icon: "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900 dark:text-fuchsia-200",
    },
} as const;

const textSizeClasses = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
} as const;

const iconContainerSizeClasses = {
    sm: "size-8",
    md: "size-10",
    lg: "size-12",
} as const;

const iconGlyphSizeClasses = {
    sm: "size-4",
    md: "size-5",
    lg: "size-6",
} as const;

const brandedIconGlyphSizeClasses = {
    sm: "size-8",
    md: "size-10",
    lg: "size-12",
} as const;

const textWeightClasses = {
    normal: "font-normal",
    medium: "font-medium",
    semibold: "font-semibold",
    bold: "font-bold",
} as const;

export function getComponentNodeAppearance(data: ComponentNodeData) {
    const { appearance } = data;
    const preset = presetClasses[appearance.preset];
    const brandedIcon = Boolean(data.customIcon) || isBrandedComponentIconName(data.icon);
    // A brand logo on its own needs no box around it
    const frameless = data.shape === "none" || (data.layout === "icon-only" && brandedIcon);

    const surfaceClassName = cn(
        !frameless && preset.surface,
        !frameless && preset.border,
        !frameless && "border",
        !frameless && (appearance.shadow ? "shadow-md" : "shadow-none"),
        frameless && "border-transparent bg-transparent shadow-none",
    );

    const surfaceStyle: CSSProperties = frameless
        ? { borderWidth: 0 }
        : {
              backgroundColor: appearance.backgroundTransparent
                  ? "transparent"
                  : (appearance.backgroundColor ?? undefined),
              borderColor: appearance.borderColor ?? undefined,
              borderStyle: appearance.borderStyle,
              borderWidth: appearance.borderStyle === "none" ? 0 : appearance.borderWidth,
          };

    // An icon on its own fills the node so it does not float in a big empty box
    const iconOnly = data.layout === "icon-only";
    // The node is the only frame around a lone icon so the tinted tile behind it is dropped
    const iconTint = iconOnly
        ? preset.icon
              .split(" ")
              .filter((name) => !/(^|:)bg-/.test(name))
              .join(" ")
        : preset.icon;
    const iconClassName = cn(
        iconTint,
        iconOnly ? "size-full" : iconContainerSizeClasses[appearance.iconSize],
    );
    const iconGlyphClassName = iconOnly
        ? brandedIcon
            ? "size-full"
            : "size-3/5"
        : brandedIcon
          ? brandedIconGlyphSizeClasses[appearance.iconSize]
          : iconGlyphSizeClasses[appearance.iconSize];
    const iconStyle: CSSProperties = {
        color: brandedIcon ? undefined : (appearance.iconColor ?? undefined),
        backgroundColor:
            brandedIcon || appearance.iconBackgroundTransparent
                ? "transparent"
                : (appearance.iconBackgroundColor ?? undefined),
    };

    const textClassName = cn(
        textSizeClasses[appearance.textSize],
        (data.umlClass || data.dbTable) && appearance.textWeight === "medium"
            ? "font-[550]"
            : textWeightClasses[appearance.textWeight],
    );
    const textStyle: CSSProperties = { color: appearance.textColor ?? undefined };

    return {
        iconClassName,
        iconGlyphClassName,
        iconStyle,
        surfaceClassName,
        surfaceStyle,
        textClassName,
        textStyle,
    };
}

export const componentPresetSwatches = {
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
} as const;

export const componentPresetColorValues = {
    default: {
        backgroundColor: "#ffffff",
        borderColor: "#d4d4d8",
        iconColor: "#18181b",
        iconBackgroundColor: "#f4f4f5",
        textColor: "#18181b",
    },
    blue: {
        backgroundColor: "#eff6ff",
        borderColor: "#bfdbfe",
        iconColor: "#1d4ed8",
        iconBackgroundColor: "#dbeafe",
        textColor: "#172554",
    },
    green: {
        backgroundColor: "#ecfdf5",
        borderColor: "#a7f3d0",
        iconColor: "#047857",
        iconBackgroundColor: "#d1fae5",
        textColor: "#022c22",
    },
    amber: {
        backgroundColor: "#fffbeb",
        borderColor: "#fde68a",
        iconColor: "#b45309",
        iconBackgroundColor: "#fef3c7",
        textColor: "#451a03",
    },
    red: {
        backgroundColor: "#fef2f2",
        borderColor: "#fecaca",
        iconColor: "#b91c1c",
        iconBackgroundColor: "#fee2e2",
        textColor: "#450a0a",
    },
    violet: {
        backgroundColor: "#f5f3ff",
        borderColor: "#ddd6fe",
        iconColor: "#6d28d9",
        iconBackgroundColor: "#ede9fe",
        textColor: "#2e1065",
    },
    slate: {
        backgroundColor: "#f8fafc",
        borderColor: "#cbd5e1",
        iconColor: "#334155",
        iconBackgroundColor: "#e2e8f0",
        textColor: "#0f172a",
    },
    orange: {
        backgroundColor: "#fff7ed",
        borderColor: "#fed7aa",
        iconColor: "#c2410c",
        iconBackgroundColor: "#ffedd5",
        textColor: "#431407",
    },
    lime: {
        backgroundColor: "#f7fee7",
        borderColor: "#d9f99d",
        iconColor: "#4d7c0f",
        iconBackgroundColor: "#ecfccb",
        textColor: "#1a2e05",
    },
    teal: {
        backgroundColor: "#f0fdfa",
        borderColor: "#99f6e4",
        iconColor: "#0f766e",
        iconBackgroundColor: "#ccfbf1",
        textColor: "#042f2e",
    },
    cyan: {
        backgroundColor: "#ecfeff",
        borderColor: "#a5f3fc",
        iconColor: "#0e7490",
        iconBackgroundColor: "#cffafe",
        textColor: "#083344",
    },
    indigo: {
        backgroundColor: "#eef2ff",
        borderColor: "#c7d2fe",
        iconColor: "#4338ca",
        iconBackgroundColor: "#e0e7ff",
        textColor: "#1e1b4b",
    },
    pink: {
        backgroundColor: "#fdf2f8",
        borderColor: "#fbcfe8",
        iconColor: "#be185d",
        iconBackgroundColor: "#fce7f3",
        textColor: "#500724",
    },
    fuchsia: {
        backgroundColor: "#fdf4ff",
        borderColor: "#f5d0fe",
        iconColor: "#a21caf",
        iconBackgroundColor: "#fae8ff",
        textColor: "#4a044e",
    },
} as const;
