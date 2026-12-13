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
    const frameless = data.shape === "none";
    const brandedIcon = Boolean(data.customIcon) || isBrandedComponentIconName(data.icon);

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

    const iconClassName = cn(preset.icon, iconContainerSizeClasses[appearance.iconSize]);
    const iconGlyphClassName = brandedIcon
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
        textWeightClasses[appearance.textWeight],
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
} as const;
