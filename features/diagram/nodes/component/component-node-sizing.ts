import type { ComponentIconSize, ComponentNodeData } from "./component-node.types";

export type ComponentNodeDimensions = {
    width: number;
    height: number;
};

const minimumDimensions = {
    horizontal: { width: 160, height: 72 },
    vertical: { width: 104, height: 120 },
    "text-only": { width: 96, height: 72 },
    "icon-only": { width: 48, height: 48 },
} as const;

const recommendedDimensions = {
    horizontal: { width: 224, height: 72 },
    vertical: { width: 120, height: 120 },
    "text-only": { width: 160, height: 72 },
    "icon-only": { width: 72, height: 72 },
} as const;

const circleMinimumDiameter = {
    horizontal: 160,
    vertical: 120,
    "text-only": 112,
    "icon-only": 56,
} as const;

const circleRecommendedDiameter = {
    horizontal: 176,
    vertical: 136,
    "text-only": 120,
    "icon-only": 72,
} as const;

const iconOnlyMinimumSize: Record<ComponentIconSize, number> = {
    sm: 48,
    md: 56,
    lg: 64,
};

type ComponentNodeSizingData = Pick<ComponentNodeData, "layout" | "shape"> & {
    appearance?: Pick<ComponentNodeData["appearance"], "iconSize">;
};

export function getMinimumComponentNodeDimensions(
    data: ComponentNodeSizingData,
): ComponentNodeDimensions {
    const iconSize = data.appearance?.iconSize ?? "md";

    if (data.shape === "circle") {
        const diameter =
            data.layout === "icon-only"
                ? Math.max(circleMinimumDiameter[data.layout], iconOnlyMinimumSize[iconSize])
                : circleMinimumDiameter[data.layout];
        return { width: diameter, height: diameter };
    }

    if (data.layout === "icon-only") {
        const size = iconOnlyMinimumSize[iconSize];
        return { width: size, height: size };
    }

    return minimumDimensions[data.layout];
}

export function getRecommendedComponentNodeDimensions(
    data: ComponentNodeSizingData,
): ComponentNodeDimensions {
    if (data.shape === "circle") {
        const diameter = circleRecommendedDiameter[data.layout];
        return { width: diameter, height: diameter };
    }

    return recommendedDimensions[data.layout];
}
