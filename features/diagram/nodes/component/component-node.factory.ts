import type { XYPosition } from "@xyflow/react";
import { nanoid } from "nanoid";
import { isComponentIconName } from "./component-node-icons";
import {
    COMPONENT_NODE_TYPE,
    DEFAULT_COMPONENT_APPEARANCE,
    DEFAULT_COMPONENT_ICON,
} from "./component-node.constants";
import { componentNodeDataSchema, componentNodeSchema } from "./component-node.schema";
import {
    getRecommendedComponentNodeDimensions,
    getMinimumComponentNodeDimensions,
} from "./component-node-sizing";
import type {
    ComponentNode,
    ComponentNodeData,
    ComponentNodeLayout,
    ComponentNodeShape,
    CreateComponentNodeDataInput,
} from "./component-node.types";

function normalizeShapeForLayout(
    layout: ComponentNodeLayout,
    shape: ComponentNodeShape,
): ComponentNodeShape {
    return layout === "horizontal" && shape === "circle" ? "rectangle" : shape;
}

export function createComponentNodeData(
    input: CreateComponentNodeDataInput = {},
): ComponentNodeData {
    const layout = input.layout ?? "horizontal";
    const shape = normalizeShapeForLayout(layout, input.shape ?? "rectangle");

    const data = {
        umlClass: input.umlClass,
        dbTable: input.dbTable,
        title: input.title?.trim() || "Component",
        description: input.description?.trim() ?? "",
        icon: input.icon && isComponentIconName(input.icon) ? input.icon : DEFAULT_COMPONENT_ICON,
        customIcon: input.customIcon,
        locked: input.locked ?? false,
        layout,
        shape,
        appearance: {
            ...DEFAULT_COMPONENT_APPEARANCE,
            ...input.appearance,
            textSize:
                shape === "circle" && input.appearance?.textSize === "lg"
                    ? "md"
                    : (input.appearance?.textSize ?? DEFAULT_COMPONENT_APPEARANCE.textSize),
        },
    };

    return componentNodeDataSchema.parse(data);
}

export function normalizeComponentNodeData(value: unknown): ComponentNodeData {
    if (!value || typeof value !== "object") return createComponentNodeData();

    const candidate = value as Record<string, unknown>;
    const appearance =
        candidate.appearance && typeof candidate.appearance === "object"
            ? (candidate.appearance as Record<string, unknown>)
            : {};
    const parsed = componentNodeDataSchema.safeParse({
        ...candidate,
        shape: candidate.shape === "square" ? "rectangle" : candidate.shape,
        appearance: {
            ...DEFAULT_COMPONENT_APPEARANCE,
            ...appearance,
        },
        icon:
            typeof candidate.icon === "string" && isComponentIconName(candidate.icon)
                ? candidate.icon
                : DEFAULT_COMPONENT_ICON,
    });
    if (!parsed.success) return createComponentNodeData();

    return {
        ...parsed.data,
        shape: normalizeShapeForLayout(parsed.data.layout, parsed.data.shape),
    };
}

export function createComponentNode(
    position: XYPosition,
    input: CreateComponentNodeDataInput = {},
): ComponentNode {
    const data = createComponentNodeData(input);

    return {
        id: nanoid(),
        type: COMPONENT_NODE_TYPE,
        position,
        ...getRecommendedComponentNodeDimensions(data),
        draggable: !data.locked,
        data,
    };
}

export function normalizeComponentNode(value: unknown): ComponentNode | null {
    if (!value || typeof value !== "object") return null;

    const candidate = value as Record<string, unknown>;
    const data = normalizeComponentNodeData(candidate.data);
    const parsed = componentNodeSchema.safeParse({
        ...candidate,
        data,
    });
    if (!parsed.success) return null;

    const dimensions = getRecommendedComponentNodeDimensions(data);
    const minimum = data.umlClass || data.dbTable ? getMinimumComponentNodeDimensions(data) : null;
    return {
        ...parsed.data,
        width: Math.max(parsed.data.width ?? dimensions.width, minimum?.width ?? 0),
        height: Math.max(parsed.data.height ?? dimensions.height, minimum?.height ?? 0),
        draggable: !data.locked,
    };
}
