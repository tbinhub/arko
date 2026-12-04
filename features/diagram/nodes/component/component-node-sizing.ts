import type { ComponentNodeData } from "./component-node.types";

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
    vertical: { width: 128, height: 128 },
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

export function getMinimumComponentNodeDimensions(
    data: Pick<ComponentNodeData, "layout" | "shape">,
): ComponentNodeDimensions {
    if (data.shape === "circle") {
        const diameter = circleMinimumDiameter[data.layout];
        return { width: diameter, height: diameter };
    }

    return minimumDimensions[data.layout];
}

export function getRecommendedComponentNodeDimensions(
    data: Pick<ComponentNodeData, "layout" | "shape">,
): ComponentNodeDimensions {
    if (data.shape === "circle") {
        const diameter = circleRecommendedDiameter[data.layout];
        return { width: diameter, height: diameter };
    }

    return recommendedDimensions[data.layout];
}
