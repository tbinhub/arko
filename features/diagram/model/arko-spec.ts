import {
    connectionAnimationModes,
    connectionAnimationSpeeds,
    connectionColorPresets,
    connectionLineStyles,
    connectionMarkers,
    multiplicities,
    type ConnectionColorPreset,
    type ConnectionEdgeData,
    type ConnectionMarker,
} from "@/features/diagram/edges/connection/connection-edge.types";
import {
    erdRelationships,
    umlRelationships,
} from "@/features/diagram/edges/connection/relationship-presets";
import { createConnectionEdgeData } from "@/features/diagram/edges/connection/connection-edge.factory";
import {
    CONNECTION_ANIMATION_TEXT_MAX_LENGTH,
    CONNECTION_BEND_POINT_LIMIT,
    CONNECTION_LABEL_MAX_LENGTH,
    CONNECTION_METADATA_MAX_LENGTH,
    DEFAULT_CONNECTION_EDGE_DATA,
} from "@/features/diagram/edges/connection/connection-edge.constants";
import { createComponentNodeData } from "@/features/diagram/nodes/component/component-node.factory";
import {
    COMPONENT_DESCRIPTION_MAX_LENGTH,
    COMPONENT_TITLE_MAX_LENGTH,
    DEFAULT_COMPONENT_ICON,
} from "@/features/diagram/nodes/component/component-node.constants";
import {
    isBrandedComponentIconName,
    type ComponentIconName,
} from "@/features/diagram/nodes/component/component-node-icons";
import { getRecommendedComponentNodeDimensions } from "@/features/diagram/nodes/component/component-node-sizing";
import {
    componentBorderStyles,
    componentBorderWidths,
    componentColorPresets,
    componentIconSizes,
    componentTextSizes,
    componentTextWeights,
    type ComponentColorPreset,
    type ComponentNodeAppearance,
} from "@/features/diagram/nodes/component/component-node.types";
import {
    SHAPE_TEXT_MAX_LENGTH,
    shapeFontSizes,
    shapeKindDefinitions,
    shapeTextAlignments,
    type ShapeKind,
} from "@/features/diagram/nodes/shape/shape-node.constants";
import { createShapeNode } from "@/features/diagram/nodes/shape/shape-node.factory";
import {
    classKinds,
    memberVisibilities,
    parseMemberInput,
    umlClassSchema,
    type MemberKind,
    type UmlClass,
} from "@/features/diagram/nodes/uml/class-model";
import {
    columnHandleId,
    dbTableSchema,
    parseColumnInput,
    parseColumnHandle,
    type DbTable,
} from "@/features/diagram/nodes/erd/table-model";
import { actions, generationModes } from "@/features/diagram/nodes/erd/constraints";
import {
    inferForeignKey,
    keyMarkers,
    syncRelationships,
} from "@/features/diagram/nodes/erd/table-relationship";
import { groupColors, type GroupColor } from "@/features/diagram/nodes/group/group-node.colors";
import { createGroupNode } from "@/features/diagram/nodes/group/group-node.factory";
import { getAbsolutePosition } from "@/features/diagram/nodes/group/group-selection";
import { attachEdgeSides, autoLayoutBest } from "./auto-layout";
import { checkGridCells, layoutOnGrid } from "./grid-layout";
import {
    routeOrthogonal,
    type RouterAxis,
    type RouterRect,
    type RouterRequest,
} from "./orthogonal-router";
import { createSequenceNode } from "@/features/diagram/nodes/sequence/sequence-node.factory";
import type { SequenceNodeData } from "@/features/diagram/nodes/sequence/sequence-model";
import { readSequenceSpec } from "@/features/diagram/nodes/sequence/sequence-spec";
import type { ArkoFileContent } from "./arko-file";
import { resolveIconName } from "./icon-catalog";
import type { DiagramEdge, DiagramNode } from "./types";

export const ARKO_SPEC_FORMAT = "arko-spec";
export const ARKO_SPEC_VERSION = 1;
export const ARKO_SPEC_MAX_NODES = 400;
export const ARKO_SPEC_MAX_EDGES = 1000;
const MAX_GRID_INDEX = 99;

const MAX_ID_LENGTH = 64;
const MAX_TITLE_LENGTH = 80;

export const specDirections = ["auto", "horizontal", "vertical"] as const;
export const specSpacings = ["compact", "normal", "spacious"] as const;
export const specEdgeShapes = ["auto", "bezier", "straight", "step"] as const;
export const specEdgeArrows = ["forward", "back", "both", "none"] as const;
export const specNodeLayouts = ["stack", "inline", "text", "icon"] as const;
export const specNodeFrames = ["card", "outline", "plain", "circle", "dashed"] as const;
export const specNodeSizes = ["sm", "md", "lg"] as const;
export const specEdgeWidths = [1, 2, 3] as const;
export const specEdgeHeads = [
    "closed",
    "open",
    "dot",
    "diamond",
    "triangle",
    "hollow-diamond",
] as const;

export const specEdgeAnimationModes = connectionAnimationModes;
export const specEdgeAnimationSpeeds = connectionAnimationSpeeds;
export const specEdgeMultiplicities = multiplicities;
export const specEdgeMarkers = connectionMarkers;
export const specRelationships = [
    ...Object.keys(umlRelationships),
    ...Object.keys(erdRelationships),
] as readonly string[];
export const specStyleKeys = [
    "fill",
    "border",
    "borderStyle",
    "borderWidth",
    "shadow",
    "textColor",
    "textSize",
    "textWeight",
    "iconColor",
    "iconBackground",
    "iconSize",
] as const;
export const specNodeKinds = ["component", "shape", "text", "class", "table", "sequence"] as const;
export const specShapes = [
    "rectangle",
    "ellipse",
    "diamond",
    "hexagon",
    "database",
    "queue",
] as const;
export const specFontSizes = shapeFontSizes;
export const specAlignments = shapeTextAlignments;
const HEX_COLOR = /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/;

const nodeLayoutNames = {
    stack: "vertical",
    inline: "horizontal",
    text: "text-only",
    icon: "icon-only",
} as const;
const edgeHeadMarkers = {
    closed: "arrow-closed",
    open: "arrow",
    dot: "circle",
    diamond: "diamond",
    triangle: "triangle-open",
    "hollow-diamond": "diamond-open",
} as const;

// Rough width of one character of a node title and the room around the text
const TITLE_CHAR = 8.6;
const TITLE_ROOM = 28;

// A node grows wider so its longest word fits on one line and is never cut in half
function fitTitle(
    size: { width: number; height: number },
    title: string,
    char: number = TITLE_CHAR,
) {
    const longest = Math.max(0, ...title.split(/\s+/).map((word) => word.length));
    // A label that is not short wraps onto two lines so each line needs about half of it
    const line = Math.max(longest, Math.ceil(title.length / 2) + 1);
    const need = Math.ceil((line * char + TITLE_ROOM) / 8) * 8;
    return { ...size, width: Math.max(size.width, need) };
}

const round8 = (value: number) => Math.ceil(value / 8) * 8;

// Size of a node by its look so a plain icon or a line of text does not sit in a big empty box
function sizeFor(
    layout: (typeof specNodeLayouts)[number],
    size: (typeof specNodeSizes)[number],
    title: string,
    base: { width: number; height: number },
    frame: (typeof specNodeFrames)[number] = "card",
) {
    if (layout === "icon") {
        const side = { sm: 56, md: 72, lg: 88 }[size];
        return { width: side, height: side };
    }
    if (layout === "text") {
        const line = Math.min(224, Math.max(96, round8(title.length * TITLE_CHAR + 40)));
        return { width: line, height: base.height };
    }
    if (layout === "inline") {
        const iconWidth = { sm: 32, md: 40, lg: 48 }[size];
        const line = round8(title.length * TITLE_CHAR + iconWidth + 44);
        return { width: Math.min(256, Math.max(160, line)), height: base.height };
    }
    // A frameless node only shows its logo and name so its cell can be much smaller
    if (frame === "plain") {
        const box = {
            sm: { width: 72, height: 80 },
            md: { width: 80, height: 96 },
            lg: { width: 112, height: 112 },
        }[size];
        return fitTitle(box, title, { sm: 7.4, md: 8.6, lg: 9.8 }[size]);
    }
    if (size === "lg") return { width: 144, height: 136 };
    return fitTitle(base, title);
}

// Lines without a chosen shape start as steps because aligned steps are straight anyway
function toLineShape(shape: (typeof specEdgeShapes)[number] | undefined) {
    if (shape === "bezier" || shape === "straight") return shape;
    return "smooth-step";
}

function routeSpecEdges(
    nodes: DiagramNode[],
    edges: DiagramEdge[],
    autoShaped: ReadonlySet<string>,
    axis?: RouterAxis,
): DiagramEdge[] {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const rects = new Map<string, RouterRect>();
    const walls: RouterRect[] = [];
    for (const node of nodes) {
        const { x, y } = getAbsolutePosition(node, byId);
        const rect = {
            left: Math.round(x),
            top: Math.round(y),
            right: Math.round(x + (node.width ?? 0)),
            bottom: Math.round(y + (node.height ?? 0)),
        };
        if (node.type === "group") walls.push(rect);
        else rects.set(node.id, rect);
    }
    const requests: RouterRequest[] = [];
    for (const edge of edges) {
        const routed = autoShaped.has(edge.id) || edge.data?.line.shape === "smooth-step";
        if (!routed || !rects.has(edge.source) || !rects.has(edge.target)) continue;
        if (edge.source === edge.target) continue;
        // A line drawn to a table column keeps its column and only the side may change
        if (parseColumnHandle(edge.sourceHandle) || parseColumnHandle(edge.targetHandle)) continue;
        // Inheritance and realization join the parent through the side that faces the child
        // so the children of one parent meet it together like a tree
        const line = edge.data?.line;
        const parentIsTarget = line?.endMarker === "triangle-open";
        const parentIsSource = line?.startMarker === "triangle-open";
        const from = rects.get(edge.source)!;
        const to = rects.get(edge.target)!;
        const above = to.bottom <= from.top;
        const below = to.top >= from.bottom;
        const apart = parentIsTarget !== parentIsSource && (above || below);
        const towardParent = parentIsTarget ? above : below;
        requests.push({
            id: edge.id,
            source: edge.source,
            target: edge.target,
            ...(apart
                ? {
                      fromSides: [
                          parentIsTarget
                              ? towardParent
                                  ? "top"
                                  : "bottom"
                              : towardParent
                                ? "bottom"
                                : "top",
                      ],
                      toSides: [
                          parentIsTarget
                              ? towardParent
                                  ? "bottom"
                                  : "top"
                              : towardParent
                                ? "top"
                                : "bottom",
                      ],
                  }
                : {}),
        });
    }
    const routes = routeOrthogonal(rects, requests, axis, walls);
    return edges.map((edge) => {
        const route = routes.get(edge.id);
        if (!edge.data || !route) return edge;
        const straight = route.points.length === 2;
        const bends = route.points.slice(1, -1);
        const shape = autoShaped.has(edge.id) && straight ? "straight" : "smooth-step";
        return {
            ...edge,
            sourceHandle: route.fromSide,
            targetHandle: route.toSide,
            data: {
                ...edge.data,
                line: {
                    ...edge.data.line,
                    shape,
                    bendPoints:
                        shape === "smooth-step" && bends.length <= CONNECTION_BEND_POINT_LIMIT
                            ? bends
                            : [],
                },
            },
        } as DiagramEdge;
    });
}

// Lines between table columns carry a foreign key and crow's foot ends that follow the columns
function finishColumnEdges(
    nodes: DiagramNode[],
    flowEdges: DiagramEdge[],
    specEdges: {
        from: string;
        arrow?: unknown;
        head?: unknown;
        startHead?: unknown;
        endHead?: unknown;
        relationship?: unknown;
        onDelete?: (typeof actions)[number];
        onUpdate?: (typeof actions)[number];
    }[],
): DiagramEdge[] {
    const tables = new Map(
        nodes.flatMap((node) =>
            node.type === "component" && node.data.dbTable
                ? [[node.id, node.data.dbTable] as const]
                : [],
        ),
    );
    const byId = new Map(nodes.map((node) => [node.id, node]));
    return flowEdges.map((edge, index) => {
        const source = tables.get(edge.source);
        const target = tables.get(edge.target);
        const spec = specEdges[index];
        if (!edge.data || !source || !target || !spec) return edge;
        if (!parseColumnHandle(edge.sourceHandle) || !parseColumnHandle(edge.targetHandle)) {
            return edge;
        }
        const key = inferForeignKey(source, target, edge);
        if (!key) return edge;
        // Tables stacked on top of each other join on the same side so the line loops outside
        const from = byId.get(edge.source);
        const to = byId.get(edge.target);
        let sourceHandle = edge.sourceHandle;
        let targetHandle = edge.targetHandle;
        if (from && to && edge.source !== edge.target) {
            const a = getAbsolutePosition(from, byId);
            const b = getAbsolutePosition(to, byId);
            const apart = a.x + (from.width ?? 0) <= b.x || b.x + (to.width ?? 0) <= a.x;
            const column = (handle: string | null | undefined) => parseColumnHandle(handle)!;
            if (!apart) {
                sourceHandle = columnHandleId(column(sourceHandle).columnId, "right");
                targetHandle = columnHandleId(column(targetHandle).columnId, "right");
            }
        }
        const explicit =
            spec.arrow !== undefined ||
            spec.head !== undefined ||
            spec.startHead !== undefined ||
            spec.endHead !== undefined ||
            spec.relationship !== undefined;
        const markers = keyMarkers(key.owner === "source" ? source : target, key);
        return {
            ...edge,
            sourceHandle,
            targetHandle,
            data: {
                ...edge.data,
                foreignKey: {
                    ...key,
                    automatic: !explicit,
                    ...(spec.onDelete ? { onDelete: spec.onDelete } : {}),
                    ...(spec.onUpdate ? { onUpdate: spec.onUpdate } : {}),
                },
                line: explicit ? edge.data.line : { ...edge.data.line, ...markers },
            },
        } as DiagramEdge;
    });
}

// A shape or a text note: no icon, the label is its text
// Returns null after it has said what is wrong with the name
function readIcon(check: Checker, where: string, value: unknown): ComponentIconName | null {
    if (typeof value !== "string" || !value.trim()) {
        check.add(`${where} field "icon" must be an icon name.`);
        return null;
    }
    const found = resolveIconName(value);
    if (found.ok) return found.name;
    if (found.reason === "ambiguous") {
        check.add(
            `${where} icon "${value}" fits several icons. Use the exact name, one of ${quoted(found.suggestions.slice(0, 6))}.`,
        );
    } else {
        check.add(
            `${where} icon "${value}" does not exist.${
                found.suggestions.length
                    ? ` Did you mean ${quoted(found.suggestions)}?`
                    : ` Pick a name from the icon list.`
            }`,
        );
    }
    return null;
}

function buildDrawnNode(node: SpecNode, draggable: boolean): DiagramNode {
    const kind: ShapeKind = node.kind === "text" ? "text" : (node.shape ?? "rectangle");
    const style = node.style ?? {};
    const definition = shapeKindDefinitions[kind];
    const built = createShapeNode(
        kind,
        { x: 0, y: 0 },
        {
            id: node.id,
            parentId: node.group,
            width: node.width,
            height: node.height,
            data: {
                text: node.label || (kind === "text" ? definition.label : ""),
                ...(node.fontSize ? { fontSize: node.fontSize } : {}),
                ...(node.align ? { align: node.align } : {}),
                ...(node.bold ? { bold: true } : {}),
                ...(node.color ? { preset: node.color } : {}),
                ...(node.locked ? { locked: true } : {}),
                ...(style.backgroundColor ? { backgroundColor: style.backgroundColor } : {}),
                ...(style.backgroundTransparent ? { backgroundTransparent: true } : {}),
                ...(style.borderColor ? { borderColor: style.borderColor } : {}),
                ...(style.borderStyle ? { borderStyle: style.borderStyle } : {}),
                ...(style.borderWidth ? { borderWidth: style.borderWidth } : {}),
                ...(style.shadow !== undefined ? { shadow: style.shadow } : {}),
                ...(style.textColor ? { textColor: style.textColor } : {}),
            },
        },
    );
    return { ...built, draggable } as DiagramNode;
}

export class ArkoSpecError extends Error {
    problems: string[];

    constructor(problems: string[]) {
        const shown = problems.slice(0, 12);
        const more = problems.length - shown.length;
        super(
            [
                `This Arko spec has ${problems.length} ${problems.length === 1 ? "problem" : "problems"} to fix.`,
                ...shown.map((problem) => `- ${problem}`),
                ...(more > 0 ? [`- and ${more} more`] : []),
            ].join("\n"),
        );
        this.name = "ArkoSpecError";
        this.problems = problems;
    }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isArkoSpec(value: unknown) {
    return isRecord(value) && value.format === ARKO_SPEC_FORMAT;
}

const nodeColorAliases: Record<string, ComponentColorPreset> = {
    gray: "slate",
    grey: "slate",
    rose: "pink",
    purple: "violet",
    yellow: "amber",
    emerald: "green",
    sky: "cyan",
    none: "default",
};
const groupColorAliases: Record<string, GroupColor> = {
    slate: "gray",
    grey: "gray",
    default: "gray",
    none: "gray",
    purple: "violet",
    yellow: "amber",
    emerald: "green",
    sky: "cyan",
};

function editDistance(a: string, b: string) {
    let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
        const current = [i];
        for (let j = 1; j <= b.length; j += 1) {
            current[j] = Math.min(
                previous[j] + 1,
                current[j - 1] + 1,
                previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
            );
        }
        previous = current;
    }
    return previous[b.length];
}

function closest(value: string, options: readonly string[]) {
    const lower = value.toLowerCase();
    const ranked = options
        .map((option) => ({ option, score: editDistance(lower, option) }))
        .sort((a, b) => a.score - b.score);
    return ranked[0] && ranked[0].score <= Math.max(2, Math.floor(value.length / 3))
        ? ranked[0].option
        : undefined;
}

function quoted(options: readonly string[]) {
    return options.map((option) => `"${option}"`).join(", ");
}

class Checker {
    problems: string[] = [];

    add(message: string) {
        this.problems.push(message);
    }

    // Reports every key that is not allowed with a hint for the likely typo
    onlyKeys(where: string, value: Record<string, unknown>, allowed: readonly string[]) {
        for (const key of Object.keys(value)) {
            if (allowed.includes(key)) continue;
            const hint = closest(key, allowed);
            this.add(
                `${where} has an unknown field "${key}".${hint ? ` Did you mean "${hint}"?` : ` Allowed fields are ${quoted(allowed)}.`}`,
            );
        }
    }

    text(
        where: string,
        field: string,
        value: unknown,
        options: { required?: boolean; max: number },
    ) {
        if (value === undefined || value === null) {
            if (options.required) this.add(`${where} needs a "${field}" text.`);
            return undefined;
        }
        if (typeof value !== "string") {
            this.add(`${where} field "${field}" must be text.`);
            return undefined;
        }
        const trimmed = value.trim();
        if (!trimmed) {
            if (options.required) this.add(`${where} field "${field}" must not be empty.`);
            return undefined;
        }
        if (trimmed.length > options.max) {
            this.add(
                `${where} field "${field}" has ${trimmed.length} characters and the limit is ${options.max}.`,
            );
            return undefined;
        }
        return trimmed;
    }

    hex(where: string, field: string, value: unknown) {
        if (value === undefined || value === null) return undefined;
        if (typeof value === "string" && HEX_COLOR.test(value.trim())) return value.trim();
        this.add(`${where} field "${field}" must be a hex color such as "#2563eb".`);
        return undefined;
    }

    // A color that is either a named preset or a hex value
    presetOrHex<T extends string>(
        where: string,
        field: string,
        value: unknown,
        allowed: readonly T[],
        aliases: Record<string, T> = {},
    ): { preset?: T; hex?: string } {
        if (typeof value === "string" && value.trim().startsWith("#")) {
            return { hex: this.hex(where, field, value) };
        }
        return { preset: this.choice(where, field, value, allowed, aliases) };
    }

    marker(where: string, field: string, value: unknown): ConnectionMarker | undefined {
        if (value === undefined || value === null) return undefined;
        if (typeof value === "string") {
            const key = value.trim().toLowerCase();
            if ((connectionMarkers as readonly string[]).includes(key)) {
                return key as ConnectionMarker;
            }
            const alias = (edgeHeadMarkers as Record<string, ConnectionMarker>)[key];
            if (alias) return alias;
        }
        this.add(
            `${where} field "${field}" must be one of ${quoted([...connectionMarkers, ...specEdgeHeads])}.`,
        );
        return undefined;
    }

    choice<T extends string>(
        where: string,
        field: string,
        value: unknown,
        allowed: readonly T[],
        aliases: Record<string, T> = {},
    ): T | undefined {
        if (value === undefined || value === null) return undefined;
        if (typeof value === "string") {
            const key = value.trim().toLowerCase();
            const direct = allowed.find((option) => option === key);
            if (direct) return direct;
            if (aliases[key]) return aliases[key];
        }
        this.add(`${where} field "${field}" must be one of ${quoted(allowed)}.`);
        return undefined;
    }
}

// Look of a node beyond its color preset. Colors are hex values or "transparent" for a fill.
type SpecStyle = Partial<ComponentNodeAppearance>;
type SpecBox = { x?: number; y?: number; width?: number; height?: number };
type SpecNode = SpecBox & {
    kind: (typeof specNodeKinds)[number];
    uml?: UmlClass;
    table?: DbTable;
    columnIds?: Map<string, string>;
    sequence?: SequenceNodeData;
    shape?: (typeof specShapes)[number];
    fontSize?: (typeof shapeFontSizes)[number];
    align?: (typeof shapeTextAlignments)[number];
    bold?: boolean;
    locked?: boolean;
    style?: SpecStyle;
    id: string;
    label: string;
    icon: ComponentIconName;
    description?: string;
    group?: string;
    color?: ComponentColorPreset;
    layout?: (typeof specNodeLayouts)[number];
    frame?: (typeof specNodeFrames)[number];
    size?: (typeof specNodeSizes)[number];
    row?: number;
    col?: number;
};
type SpecGroup = SpecBox & {
    id: string;
    label: string;
    group?: string;
    color?: GroupColor;
    icon: ComponentIconName | null;
    frame: boolean;
    description?: string;
    transparent?: boolean;
    locked?: boolean;
};
type SpecAnimation = {
    enabled: boolean;
    mode?: (typeof connectionAnimationModes)[number];
    speed?: (typeof connectionAnimationSpeeds)[number];
    icon?: ComponentIconName;
    text?: string;
    color?: string;
    background?: string;
};
type SpecEdge = {
    from: string;
    to: string;
    fromColumn?: string;
    toColumn?: string;
    onDelete?: (typeof actions)[number];
    onUpdate?: (typeof actions)[number];
    label?: string;
    labelColor?: string;
    metadata?: string;
    lineColor?: string;
    relationship?: string;
    startHead?: ConnectionMarker;
    endHead?: ConnectionMarker;
    fromMultiplicity?: (typeof multiplicities)[number];
    toMultiplicity?: (typeof multiplicities)[number];
    animation?: SpecAnimation;
    color?: ConnectionColorPreset;
    line?: (typeof connectionLineStyles)[number];
    shape?: (typeof specEdgeShapes)[number];
    arrow?: (typeof specEdgeArrows)[number];
    width?: (typeof specEdgeWidths)[number];
    head?: (typeof specEdgeHeads)[number];
    animated?: boolean;
};

// Reads the look of a node: custom colors, border, shadow, text and icon sizes
function readStyle(check: Checker, where: string, value: unknown): SpecStyle | undefined {
    if (value === undefined) return undefined;
    if (!isRecord(value)) {
        check.add(`${where} field "style" must be an object.`);
        return undefined;
    }
    const spot = `${where} style`;
    check.onlyKeys(spot, value, specStyleKeys);
    const style: SpecStyle = {};
    const colorOrClear = (field: "fill" | "iconBackground") => {
        const raw = value[field];
        if (raw === undefined) return undefined;
        if (typeof raw === "string" && raw.trim().toLowerCase() === "transparent") {
            return "transparent" as const;
        }
        return check.hex(spot, field, raw);
    };
    const fill = colorOrClear("fill");
    if (fill === "transparent") style.backgroundTransparent = true;
    else if (fill) style.backgroundColor = fill as `#${string}`;
    const iconBackground = colorOrClear("iconBackground");
    if (iconBackground === "transparent") style.iconBackgroundTransparent = true;
    else if (iconBackground) style.iconBackgroundColor = iconBackground as `#${string}`;
    const border = check.hex(spot, "border", value.border);
    if (border) style.borderColor = border as `#${string}`;
    const textColor = check.hex(spot, "textColor", value.textColor);
    if (textColor) style.textColor = textColor as `#${string}`;
    const iconColor = check.hex(spot, "iconColor", value.iconColor);
    if (iconColor) style.iconColor = iconColor as `#${string}`;
    const borderStyle = check.choice(spot, "borderStyle", value.borderStyle, componentBorderStyles);
    if (borderStyle) style.borderStyle = borderStyle;
    if (value.borderWidth !== undefined) {
        if ((componentBorderWidths as readonly unknown[]).includes(value.borderWidth)) {
            style.borderWidth = value.borderWidth as 1 | 2 | 3;
        } else check.add(`${spot} field "borderWidth" must be 1, 2 or 3.`);
    }
    if (value.shadow !== undefined) {
        if (typeof value.shadow === "boolean") style.shadow = value.shadow;
        else check.add(`${spot} field "shadow" must be true or false.`);
    }
    const textSize = check.choice(spot, "textSize", value.textSize, componentTextSizes);
    if (textSize) style.textSize = textSize;
    const textWeight = check.choice(spot, "textWeight", value.textWeight, componentTextWeights);
    if (textWeight) style.textWeight = textWeight;
    const iconSize = check.choice(spot, "iconSize", value.iconSize, componentIconSizes);
    if (iconSize) style.iconSize = iconSize;
    return style;
}

// Reads x, y, width and height: where a node sits and how big it is, in pixels
function readBox(check: Checker, where: string, raw: Record<string, unknown>): SpecBox {
    const box: SpecBox = {};
    for (const field of ["x", "y"] as const) {
        const value = raw[field];
        if (value === undefined) continue;
        if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > 100000) {
            check.add(`${where} field "${field}" must be a number of pixels.`);
        } else box[field] = Math.round(value);
    }
    for (const field of ["width", "height"] as const) {
        const value = raw[field];
        if (value === undefined) continue;
        if (typeof value !== "number" || !Number.isFinite(value) || value < 16 || value > 4000) {
            check.add(`${where} field "${field}" must be a size in pixels from 16 to 4000.`);
        } else box[field] = Math.round(value);
    }
    if ((box.x === undefined) !== (box.y === undefined)) {
        check.add(`${where} needs both "x" and "y" or neither.`);
    }
    return box;
}

const foreignActions: Record<string, (typeof actions)[number]> = {
    cascade: "Cascade",
    restrict: "Restrict",
    "set null": "Set null",
    "set-null": "Set null",
    "set default": "Set default",
    "set-default": "Set default",
    "no action": "No action",
    "no-action": "No action",
};

// Reads the members of a class from one line strings or from objects
function readMembers(
    check: Checker,
    where: string,
    section: "fields" | "methods" | "values",
    value: unknown,
) {
    if (value === undefined) return [];
    if (!Array.isArray(value) || value.length > 200) {
        check.add(`${where} field "${section}" must be a list of at most 200 members.`);
        return [];
    }
    const kind: MemberKind =
        section === "fields" ? "field" : section === "methods" ? "method" : "value";
    const rows: unknown[] = [];
    value.forEach((item, index) => {
        const spot = `${where} ${section}[${index}]`;
        if (typeof item === "string") {
            const member = parseMemberInput(item, kind, "+");
            if (member) rows.push(section === "values" ? member.signature : member);
            else check.add(`${spot} is empty.`);
            return;
        }
        if (!isRecord(item) || section === "values") {
            check.add(
                section === "values"
                    ? `${spot} must be a text.`
                    : `${spot} must be a text such as "- count: int" or an object with "signature".`,
            );
            return;
        }
        check.onlyKeys(spot, item, ["visibility", "signature", "static", "abstract", "modifiers"]);
        const signature = check.text(spot, "signature", item.signature, {
            required: true,
            max: 512,
        });
        const visibility = check.choice(
            spot,
            "visibility",
            item.visibility ?? "+",
            memberVisibilities.map((entry) => entry.symbol),
            Object.fromEntries(memberVisibilities.map((entry) => [entry.label, entry.symbol])),
        );
        for (const flag of ["static", "abstract"] as const) {
            if (item[flag] !== undefined && typeof item[flag] !== "boolean") {
                check.add(`${spot} field "${flag}" must be true or false.`);
            }
        }
        if (signature) {
            rows.push({
                visibility: visibility ?? "+",
                signature,
                ...(item.static === true ? { static: true } : {}),
                ...(item.abstract === true ? { abstract: true } : {}),
                ...(Array.isArray(item.modifiers) ? { modifiers: item.modifiers } : {}),
            });
        }
    });
    return rows;
}

// Reads the "class" object of a UML class node
function readClass(check: Checker, where: string, value: unknown): UmlClass | undefined {
    if (!isRecord(value)) {
        check.add(`${where} field "class" must be an object.`);
        return undefined;
    }
    const spot = `${where} class`;
    check.onlyKeys(spot, value, ["type", "stereotype", "generics", "values", "fields", "methods"]);
    const type = check.choice(spot, "type", value.type, classKinds, {
        enum: "enumeration",
        enumeration: "enumeration",
        "abstract class": "abstract",
    });
    const stereotype = check.text(spot, "stereotype", value.stereotype, { max: 40 });
    let generics: string[] | undefined;
    if (value.generics !== undefined) {
        if (
            Array.isArray(value.generics) &&
            value.generics.every((item) => typeof item === "string")
        ) {
            generics = value.generics as string[];
        } else check.add(`${spot} field "generics" must be a list of names such as ["T"].`);
    }
    const parsed = umlClassSchema.safeParse({
        kind: type,
        stereotype,
        genericParameters: generics,
        values:
            type === "enumeration" ? readMembers(check, spot, "values", value.values) : undefined,
        fields: readMembers(check, spot, "fields", value.fields),
        methods: readMembers(check, spot, "methods", value.methods),
    });
    if (type !== "enumeration" && value.values !== undefined) {
        check.add(`${spot} has "values" and only an enumeration has values. Set "type": "enum".`);
    }
    if (!parsed.success) {
        check.add(`${spot} is not valid: ${parsed.error.issues[0]?.message ?? "unknown problem"}.`);
        return undefined;
    }
    return parsed.data;
}

const columnBooleans = ["pk", "fk", "notNull", "unique"] as const;

// Reads the "table" object of a database table node and gives each column an id from its name
function readTable(check: Checker, where: string, value: unknown) {
    if (!isRecord(value)) {
        check.add(`${where} field "table" must be an object.`);
        return undefined;
    }
    const spot = `${where} table`;
    check.onlyKeys(spot, value, ["columns", "indexes", "checks"]);
    if (!Array.isArray(value.columns) || value.columns.length === 0 || value.columns.length > 200) {
        check.add(`${spot} field "columns" must be a list of 1 to 200 columns.`);
        return undefined;
    }
    const ids = new Map<string, string>();
    const columns: unknown[] = [];
    value.columns.forEach((item, index) => {
        const here = `${spot} columns[${index}]`;
        let column: Record<string, unknown> | undefined;
        if (typeof item === "string") {
            const parsed = parseColumnInput(item);
            if (!parsed) check.add(`${here} is empty. Write it like "email varchar(255) nn uq".`);
            else column = { ...parsed };
        } else if (isRecord(item)) {
            check.onlyKeys(here, item, [
                "name",
                "type",
                ...columnBooleans,
                "primaryKey",
                "foreignKey",
                "default",
                "note",
                "generation",
            ]);
            const name = check.text(here, "name", item.name, { required: true, max: 64 });
            for (const flag of columnBooleans) {
                if (item[flag] !== undefined && typeof item[flag] !== "boolean") {
                    check.add(`${here} field "${flag}" must be true or false.`);
                }
            }
            const generation = check.choice(here, "generation", item.generation, generationModes);
            if (name) {
                column = {
                    name,
                    type: check.text(here, "type", item.type, { max: 48 }) ?? "varchar(255)",
                    ...((item.pk ?? item.primaryKey) === true ? { primaryKey: true } : {}),
                    ...((item.fk ?? item.foreignKey) === true ? { foreignKey: true } : {}),
                    ...(item.notNull === true ? { notNull: true } : {}),
                    ...(item.unique === true ? { unique: true } : {}),
                    ...(typeof item.default === "string" ? { defaultValue: item.default } : {}),
                    ...(typeof item.note === "string" ? { note: item.note } : {}),
                    ...(generation ? { generation } : {}),
                };
            }
        } else {
            check.add(`${here} must be a text such as "id uuid pk" or an object with "name".`);
        }
        if (!column) return;
        const name = String(column.name);
        if (ids.has(name)) {
            check.add(`${here} reuses the column name "${name}".`);
            return;
        }
        const id = `c-${ids.size}`;
        ids.set(name, id);
        columns.push({ ...column, id });
    });
    // Indexes name their columns and are stored by column id
    const indexes: unknown[] = [];
    if (value.indexes !== undefined) {
        if (!Array.isArray(value.indexes)) check.add(`${spot} field "indexes" must be a list.`);
        else {
            value.indexes.forEach((item, index) => {
                const here = `${spot} indexes[${index}]`;
                if (!isRecord(item) || !Array.isArray(item.columns)) {
                    check.add(`${here} must be an object with "columns", a list of column names.`);
                    return;
                }
                check.onlyKeys(here, item, ["name", "columns", "unique"]);
                const missing = item.columns.filter((name) => !ids.has(String(name)));
                if (missing.length) {
                    check.add(
                        `${here} uses columns the table does not have: ${quoted(missing.map(String))}.`,
                    );
                    return;
                }
                indexes.push({
                    id: `i-${index}`,
                    name: typeof item.name === "string" ? item.name : `idx_${index + 1}`,
                    kind: item.unique === true ? "Unique index" : "Index",
                    parts: item.columns.map((name) => ({
                        column: ids.get(String(name)),
                        direction: "ASC",
                    })),
                });
            });
        }
    }
    const checks: unknown[] = [];
    if (value.checks !== undefined) {
        if (!Array.isArray(value.checks)) check.add(`${spot} field "checks" must be a list.`);
        else {
            value.checks.forEach((item, index) => {
                const here = `${spot} checks[${index}]`;
                if (!isRecord(item) || typeof item.expression !== "string") {
                    check.add(`${here} must be an object with "expression".`);
                    return;
                }
                checks.push({
                    id: `k-${index}`,
                    name: typeof item.name === "string" ? item.name : `check_${index + 1}`,
                    expression: item.expression,
                });
            });
        }
    }
    const parsed = dbTableSchema.safeParse({
        columns,
        ...(indexes.length ? { indexes } : {}),
        ...(checks.length ? { checks } : {}),
    });
    if (!parsed.success) {
        check.add(`${spot} is not valid: ${parsed.error.issues[0]?.message ?? "unknown problem"}.`);
        return undefined;
    }
    return { table: parsed.data, ids };
}

function readIds(check: Checker, list: unknown[], kind: string, seen: Map<string, string>) {
    const ids: (string | undefined)[] = [];
    list.forEach((raw, index) => {
        const where = `${kind}[${index}]`;
        if (!isRecord(raw)) {
            check.add(`${where} must be an object.`);
            ids.push(undefined);
            return;
        }
        const id = check.text(where, "id", raw.id, { required: true, max: MAX_ID_LENGTH });
        if (id) {
            const earlier = seen.get(id);
            if (earlier) {
                check.add(`${where} reuses the id "${id}" that ${earlier} already has.`);
            } else {
                seen.set(id, where);
            }
        }
        ids.push(id);
    });
    return ids;
}

function readList(check: Checker, value: unknown, field: string, max: number) {
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
        check.add(`"${field}" must be a list.`);
        return [];
    }
    if (value.length > max) {
        check.add(`"${field}" has ${value.length} items and the limit is ${max}.`);
        return [];
    }
    return value;
}

// Turns the short agent format into a complete diagram
// Every problem found is reported together so one round of fixes is enough
export function buildDiagramFromSpec(value: unknown): ArkoFileContent {
    const check = new Checker();
    if (!isRecord(value)) throw new ArkoSpecError(["The spec must be a JSON object."]);

    if (typeof value.version !== "number") {
        check.add(`"version" must be the number ${ARKO_SPEC_VERSION}.`);
    } else if (value.version > ARKO_SPEC_VERSION) {
        throw new Error("This file was created by a newer version of Arko.");
    }
    check.onlyKeys("The spec", value, [
        "$schema",
        "format",
        "version",
        "title",
        "direction",
        "spacing",
        "nodes",
        "groups",
        "edges",
    ]);

    const title = check.text("The spec", "title", value.title, { max: MAX_TITLE_LENGTH });
    const direction = check.choice("The spec", "direction", value.direction, specDirections);
    const spacing = check.choice("The spec", "spacing", value.spacing, specSpacings);

    const rawNodes = readList(check, value.nodes, "nodes", ARKO_SPEC_MAX_NODES);
    const rawGroups = readList(check, value.groups, "groups", ARKO_SPEC_MAX_NODES);
    const rawEdges = readList(check, value.edges, "edges", ARKO_SPEC_MAX_EDGES);
    if (rawNodes.length + rawGroups.length > ARKO_SPEC_MAX_NODES) {
        check.add(`Nodes and groups together are limited to ${ARKO_SPEC_MAX_NODES}.`);
    }
    if (rawNodes.length === 0 && check.problems.length === 0) {
        check.add(`"nodes" needs at least one node.`);
    }

    const seen = new Map<string, string>();
    const groupIds = readIds(check, rawGroups, "groups", seen);
    const nodeIds = readIds(check, rawNodes, "nodes", seen);

    const groups: SpecGroup[] = [];
    rawGroups.forEach((raw, index) => {
        const id = groupIds[index];
        if (!id || !isRecord(raw)) return;
        const where = `groups[${index}] ("${id}")`;
        check.onlyKeys(where, raw, [
            "id",
            "label",
            "group",
            "color",
            "description",
            "transparent",
            "locked",
            "icon",
            "frame",
            "x",
            "y",
            "width",
            "height",
        ]);
        const label = check.text(where, "label", raw.label, {
            required: true,
            max: MAX_TITLE_LENGTH,
        });
        const color = check.choice(where, "color", raw.color, groupColors, groupColorAliases);
        const parent = check.text(where, "group", raw.group, { max: MAX_ID_LENGTH });
        const description = check.text(where, "description", raw.description, {
            max: COMPONENT_DESCRIPTION_MAX_LENGTH,
        });
        for (const field of ["transparent", "locked", "frame"] as const) {
            if (raw[field] !== undefined && typeof raw[field] !== "boolean") {
                check.add(`${where} field "${field}" must be true or false.`);
            }
        }
        const icon = raw.icon === undefined ? null : readIcon(check, where, raw.icon);
        if (label) {
            groups.push({
                icon,
                frame: raw.frame === true,
                id,
                label,
                group: parent,
                color,
                description,
                transparent: raw.transparent === true,
                locked: raw.locked === true,
                ...readBox(check, where, raw),
            });
        }
    });

    const nodes: SpecNode[] = [];
    rawNodes.forEach((raw, index) => {
        const id = nodeIds[index];
        if (!id || !isRecord(raw)) return;
        const where = `nodes[${index}] ("${id}")`;
        check.onlyKeys(where, raw, [
            "id",
            "label",
            "icon",
            "group",
            "color",
            "description",
            "layout",
            "frame",
            "size",
            "row",
            "col",
            "locked",
            "style",
            "x",
            "y",
            "width",
            "height",
            "kind",
            "shape",
            "fontSize",
            "align",
            "bold",
            "class",
            "table",
            "sequence",
        ]);
        // A "shape" field alone makes a shape, and a note is a node of kind "text"
        const kind =
            check.choice(where, "kind", raw.kind, specNodeKinds, {
                note: "text",
                label: "text",
                box: "shape",
            }) ??
            (raw.shape !== undefined
                ? "shape"
                : raw.class !== undefined
                  ? "class"
                  : raw.table !== undefined
                    ? "table"
                    : raw.sequence !== undefined
                      ? "sequence"
                      : "component");
        const drawn = kind === "shape" || kind === "text";
        if (drawn) {
            for (const field of ["icon", "layout", "frame", "size", "description"]) {
                if (raw[field] !== undefined) {
                    check.add(
                        `${where} is a ${kind} and has no "${field}". Remove it or use a component node.`,
                    );
                }
            }
        } else {
            if (kind === "sequence") {
                for (const field of [
                    "layout",
                    "frame",
                    "size",
                    "icon",
                    "style",
                    "color",
                    "description",
                    "width",
                    "height",
                ]) {
                    if (raw[field] !== undefined) {
                        check.add(
                            `${where} is a sequence and has no "${field}". Its size follows its messages.`,
                        );
                    }
                }
            }
            if (kind === "class" || kind === "table") {
                for (const field of ["layout", "frame", "size"]) {
                    if (raw[field] !== undefined) {
                        check.add(
                            `${where} is a ${kind} and has no "${field}". Its size follows its content.`,
                        );
                    }
                }
            }
            for (const field of ["shape", "fontSize", "align", "bold"]) {
                if (raw[field] !== undefined) {
                    check.add(
                        `${where} is a ${kind} and has no "${field}". Use kind "shape" or "text" for it.`,
                    );
                }
            }
        }
        const shape = check.choice(where, "shape", raw.shape, specShapes, {
            circle: "ellipse",
            oval: "ellipse",
            box: "rectangle",
            cylinder: "database",
            db: "database",
        });
        const fontSize = check.choice(where, "fontSize", raw.fontSize, shapeFontSizes);
        const align = check.choice(where, "align", raw.align, shapeTextAlignments);
        if (raw.bold !== undefined && typeof raw.bold !== "boolean") {
            check.add(`${where} field "bold" must be true or false.`);
        }
        const cell = (field: "row" | "col") => {
            const value = raw[field];
            if (value === undefined) return undefined;
            if (
                typeof value !== "number" ||
                !Number.isInteger(value * 2) ||
                value < 0 ||
                value > MAX_GRID_INDEX
            ) {
                check.add(
                    `${where} field "${field}" must be a whole or half number from 0 to ${MAX_GRID_INDEX}.`,
                );
                return undefined;
            }
            return value;
        };
        const row = cell("row");
        const col = cell("col");
        if ((row === undefined) !== (col === undefined)) {
            check.add(`${where} needs both "row" and "col" or neither.`);
        }
        const label = check.text(where, "label", raw.label, {
            required: !drawn,
            max: drawn ? SHAPE_TEXT_MAX_LENGTH : COMPONENT_TITLE_MAX_LENGTH,
        });
        const description = check.text(where, "description", raw.description, {
            max: COMPONENT_DESCRIPTION_MAX_LENGTH,
        });
        const color = check.choice(
            where,
            "color",
            raw.color,
            componentColorPresets,
            nodeColorAliases,
        );
        const parent = check.text(where, "group", raw.group, { max: MAX_ID_LENGTH });
        const layout = check.choice(where, "layout", raw.layout, specNodeLayouts, {
            vertical: "stack",
            horizontal: "inline",
            "text-only": "text",
            "icon-only": "icon",
            row: "inline",
        });
        const frame = check.choice(where, "frame", raw.frame, specNodeFrames, {
            box: "card",
            solid: "card",
            none: "plain",
            frameless: "plain",
            transparent: "outline",
            round: "circle",
        });
        const size = check.choice(where, "size", raw.size, specNodeSizes, {
            small: "sm",
            medium: "md",
            large: "lg",
        });

        let icon: ComponentIconName =
            kind === "class" ? "braces" : kind === "table" ? "database" : DEFAULT_COMPONENT_ICON;
        if (!drawn && kind !== "sequence" && raw.icon !== undefined && raw.icon !== null) {
            icon = readIcon(check, where, raw.icon) ?? icon;
        }
        if (raw.locked !== undefined && typeof raw.locked !== "boolean") {
            check.add(`${where} field "locked" must be true or false.`);
        }
        const style = readStyle(check, where, raw.style);
        if (drawn && isRecord(raw.style)) {
            for (const field of [
                "iconColor",
                "iconBackground",
                "iconSize",
                "textSize",
                "textWeight",
            ]) {
                if (raw.style[field] !== undefined) {
                    check.add(
                        `${where} style has no "${field}" for a ${kind}. Use "fontSize" and "bold" for the text.`,
                    );
                }
            }
        }
        const box = readBox(check, where, raw);
        let uml: UmlClass | undefined;
        let table: DbTable | undefined;
        let columnIds: Map<string, string> | undefined;
        if (kind === "class") {
            if (raw.class === undefined) {
                check.add(`${where} is a class and needs a "class" object. Give it at least {} .`);
            } else uml = readClass(check, where, raw.class);
        } else if (raw.class !== undefined) {
            check.add(`${where} has a "class" object. Use kind "class" for a UML class.`);
        }
        if (kind === "table") {
            if (raw.table === undefined) {
                check.add(`${where} is a table and needs a "table" object with "columns".`);
            } else {
                const read = readTable(check, where, raw.table);
                table = read?.table;
                columnIds = read?.ids;
            }
        } else if (raw.table !== undefined) {
            check.add(`${where} has a "table" object. Use kind "table" for a database table.`);
        }
        let sequence: SequenceNodeData | undefined;
        if (kind === "sequence") {
            if (raw.sequence === undefined) {
                check.add(
                    `${where} is a sequence and needs a "sequence" object with "participants" and "messages".`,
                );
            } else {
                sequence = readSequenceSpec(
                    where,
                    raw.sequence,
                    label ?? "",
                    raw.locked === true,
                    (problem) => check.add(problem),
                    (spot, value) => readIcon(check, spot, value),
                );
            }
        } else if (raw.sequence !== undefined) {
            check.add(`${where} has a "sequence" object. Use kind "sequence" for it.`);
        }
        if (label || drawn) {
            nodes.push({
                sequence,
                ...box,
                kind,
                shape,
                fontSize,
                align,
                uml,
                table,
                columnIds,
                bold: raw.bold === true,
                locked: raw.locked === true,
                style,
                id,
                label: label ?? "",
                icon,
                description,
                group: parent,
                color,
                layout,
                frame,
                size,
                row,
                col,
            });
        }
    });

    // Every group reference must point to a group and nesting must not loop
    const groupById = new Map(groups.map((group) => [group.id, group]));
    const checkParent = (where: string, parent: string | undefined) => {
        if (!parent) return;
        if (groupById.has(parent)) return;
        const colorName = parent.toLowerCase();
        if (seen.has(parent)) {
            check.add(`${where} uses "${parent}" as its group but that is a node and not a group.`);
        } else if (
            (componentColorPresets as readonly string[]).includes(colorName) ||
            (groupColors as readonly string[]).includes(colorName)
        ) {
            check.add(
                `${where} has "group": "${parent}" which is a color. Write "color": "${parent}" for a color. "group" only takes the id of an entry in "groups".`,
            );
        } else {
            const hint = closest(parent, [...groupById.keys()]);
            check.add(
                `${where} uses the group "${parent}" that is not listed in "groups".${hint ? ` Did you mean "${hint}"?` : ""}`,
            );
        }
    };
    groups.forEach((group) => checkParent(`group "${group.id}"`, group.group));
    nodes.forEach((node) => checkParent(`node "${node.id}"`, node.group));
    for (const group of groups) {
        const trail = new Set<string>([group.id]);
        for (let parent = group.group; parent; parent = groupById.get(parent)?.group) {
            if (trail.has(parent)) {
                check.add(`The groups "${group.id}" and "${parent}" contain each other.`);
                break;
            }
            trail.add(parent);
        }
    }
    const used = new Set<string>();
    for (const item of [...groups, ...nodes]) {
        if (item.group) used.add(item.group);
    }
    for (const group of groups) {
        if (!used.has(group.id) && !group.frame) {
            check.add(`The group "${group.id}" is empty. Put a node or a group inside it.`);
        }
    }

    // Grid places are all or nothing so the agent either lays out everything or leaves it to Arko
    const placed = nodes.filter((node) => node.row !== undefined);
    if (placed.length > 0 && placed.length < nodes.length) {
        const missing = nodes.filter((node) => node.row === undefined).map((node) => node.id);
        check.add(
            `Some nodes have "row" and "col" and others do not. Give them to every node or to none. Missing on ${quoted(missing.slice(0, 8))}.`,
        );
    }
    const onGrid = placed.length > 0 && placed.length === nodes.length;

    // Pixel places are all or nothing too, and they replace the grid and the automatic layout
    const boxed = nodes.filter((node) => node.x !== undefined);
    const boxedGroups = groups.filter((group) => group.x !== undefined);
    const manual = boxed.length > 0 || boxedGroups.length > 0;
    if (manual) {
        if (placed.length > 0) {
            check.add(`Use either "row" and "col" or "x" and "y" and not both.`);
        }
        if (boxed.length < nodes.length) {
            const missing = nodes.filter((node) => node.x === undefined).map((node) => node.id);
            check.add(
                `Some nodes have "x" and "y" and others do not. Give them to every node or to none. Missing on ${quoted(missing.slice(0, 8))}.`,
            );
        }
        for (const group of groups) {
            if (group.x === undefined || group.width === undefined || group.height === undefined) {
                check.add(
                    `The group "${group.id}" needs "x", "y", "width" and "height" because the nodes are placed by pixels.`,
                );
            }
        }
    }

    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    const edges: SpecEdge[] = [];
    rawEdges.forEach((raw, index) => {
        const where = `edges[${index}]`;
        if (!isRecord(raw)) {
            check.add(`${where} must be an object.`);
            return;
        }
        const source = { ...raw };
        // The words source and target are accepted for from and to
        if (source.from === undefined && source.source !== undefined) source.from = source.source;
        if (source.to === undefined && source.target !== undefined) source.to = source.target;
        delete source.source;
        delete source.target;
        check.onlyKeys(where, source, [
            "from",
            "to",
            "label",
            "labelColor",
            "metadata",
            "color",
            "line",
            "shape",
            "arrow",
            "width",
            "head",
            "startHead",
            "endHead",
            "relationship",
            "fromMultiplicity",
            "toMultiplicity",
            "animated",
            "animation",
            "fromColumn",
            "toColumn",
            "onDelete",
            "onUpdate",
        ]);
        const ends = (["from", "to"] as const).map((field) => {
            const id = check.text(where, field, source[field], {
                required: true,
                max: MAX_ID_LENGTH,
            });
            if (!id) return undefined;
            if (nodeById.has(id)) {
                if (nodeById.get(id)!.kind === "text") {
                    check.add(
                        `${where} field "${field}" points at the text "${id}". A text has no connection points, so use a shape or a component.`,
                    );
                    return undefined;
                }
                if (nodeById.get(id)!.kind === "sequence") {
                    check.add(
                        `${where} field "${field}" points at the sequence "${id}". A sequence has no connection points, so write its calls in "sequence.messages".`,
                    );
                    return undefined;
                }
                return id;
            }
            if (groupById.has(id)) {
                check.add(
                    `${where} field "${field}" points at the group "${id}". Lines connect nodes and not groups.`,
                );
            } else {
                const hint = closest(id, [...nodeById.keys()]);
                check.add(
                    `${where} field "${field}" uses the node "${id}" that does not exist.${hint ? ` Did you mean "${hint}"?` : ""}`,
                );
            }
            return undefined;
        });
        const label = check.text(where, "label", source.label, {
            max: CONNECTION_LABEL_MAX_LENGTH,
        });
        const columnRefs = (["fromColumn", "toColumn"] as const).map((field, at) => {
            const name = check.text(where, field, source[field], { max: 64 });
            if (!name || !ends[at]) return undefined;
            const owner = nodeById.get(ends[at]!)!;
            if (owner.kind !== "table" || !owner.columnIds) {
                check.add(`${where} field "${field}" needs "${ends[at]}" to be a table.`);
                return undefined;
            }
            if (!owner.columnIds.has(name)) {
                const hint = closest(name, [...owner.columnIds.keys()]);
                check.add(
                    `${where} field "${field}" uses the column "${name}" that "${ends[at]}" does not have.${hint ? ` Did you mean "${hint}"?` : ""}`,
                );
                return undefined;
            }
            return name;
        });
        const onDelete = check.choice(where, "onDelete", source.onDelete, actions, foreignActions);
        const onUpdate = check.choice(where, "onUpdate", source.onUpdate, actions, foreignActions);
        const lineColor = check.presetOrHex(
            where,
            "color",
            source.color,
            connectionColorPresets,
            nodeColorAliases as Record<string, ConnectionColorPreset>,
        );
        const color = lineColor.preset;
        const labelColor = check.hex(where, "labelColor", source.labelColor);
        const metadata = check.text(where, "metadata", source.metadata, {
            max: CONNECTION_METADATA_MAX_LENGTH,
        });
        const startHead = check.marker(where, "startHead", source.startHead);
        const endHead = check.marker(where, "endHead", source.endHead);
        const fromMultiplicity = check.choice(
            where,
            "fromMultiplicity",
            source.fromMultiplicity,
            multiplicities,
        );
        const toMultiplicity = check.choice(
            where,
            "toMultiplicity",
            source.toMultiplicity,
            multiplicities,
        );
        const relationship = check.choice(
            where,
            "relationship",
            source.relationship,
            specRelationships as readonly string[],
            { "one to many": "one-to-many", "many to one": "many-to-one" },
        );
        let animation: SpecAnimation | undefined;
        if (source.animation !== undefined) {
            if (!isRecord(source.animation)) {
                check.add(`${where} field "animation" must be an object.`);
            } else {
                const spot = `${where} animation`;
                check.onlyKeys(spot, source.animation, [
                    "enabled",
                    "mode",
                    "speed",
                    "icon",
                    "text",
                    "color",
                    "background",
                ]);
                const enabled = source.animation.enabled;
                if (enabled !== undefined && typeof enabled !== "boolean") {
                    check.add(`${spot} field "enabled" must be true or false.`);
                }
                let icon: ComponentIconName | undefined;
                if (source.animation.icon !== undefined) {
                    const found = resolveIconName(String(source.animation.icon));
                    if (found.ok) icon = found.name;
                    else
                        check.add(
                            `${spot} icon "${String(source.animation.icon)}" does not exist.`,
                        );
                }
                animation = {
                    enabled: enabled !== false,
                    mode: check.choice(
                        spot,
                        "mode",
                        source.animation.mode,
                        connectionAnimationModes,
                    ),
                    speed: check.choice(
                        spot,
                        "speed",
                        source.animation.speed,
                        connectionAnimationSpeeds,
                    ),
                    icon,
                    text: check.text(spot, "text", source.animation.text, {
                        max: CONNECTION_ANIMATION_TEXT_MAX_LENGTH,
                    }),
                    color: check.hex(spot, "color", source.animation.color),
                    background: check.hex(spot, "background", source.animation.background),
                };
            }
        }
        const line = check.choice(where, "line", source.line, connectionLineStyles);
        const shape = check.choice(where, "shape", source.shape, specEdgeShapes, {
            "smooth-step": "step",
            smoothstep: "step",
            curved: "bezier",
            curve: "bezier",
        });
        const arrow = check.choice(where, "arrow", source.arrow, specEdgeArrows);
        const head = check.choice(where, "head", source.head, specEdgeHeads, {
            arrow: "closed",
            "arrow-closed": "closed",
            "arrow-open": "open",
            circle: "dot",
            "triangle-open": "triangle",
            "diamond-open": "hollow-diamond",
        });
        let width: (typeof specEdgeWidths)[number] | undefined;
        if (source.width !== undefined) {
            if (specEdgeWidths.includes(source.width as 1)) width = source.width as 1 | 2 | 3;
            else check.add(`${where} field "width" must be 1, 2 or 3.`);
        }
        if (source.animated !== undefined && typeof source.animated !== "boolean") {
            check.add(`${where} field "animated" must be true or false.`);
        }
        if (ends[0] && ends[1]) {
            edges.push({
                from: ends[0],
                to: ends[1],
                fromColumn: columnRefs[0],
                toColumn: columnRefs[1],
                onDelete,
                onUpdate,
                label,
                labelColor,
                metadata,
                lineColor: lineColor.hex,
                relationship,
                startHead,
                endHead,
                fromMultiplicity,
                toMultiplicity,
                animation,
                color,
                line,
                shape,
                arrow,
                width,
                head,
                animated: source.animated === true,
            });
        }
    });

    if (check.problems.length > 0) throw new ArkoSpecError(check.problems);

    // Parents must come before their children so groups go first and shallow ones before deep ones
    const depthOf = (group: SpecGroup) => {
        let depth = 0;
        for (let parent = group.group; parent; parent = groupById.get(parent)?.group) depth += 1;
        return depth;
    };
    // Locking a group also locks what is inside it so nothing in it can be dragged
    const insideLockedGroup = (parent: string | undefined) => {
        for (let at = parent; at; at = groupById.get(at)?.group) {
            if (groupById.get(at)?.locked) return true;
        }
        return false;
    };
    const flowNodes: DiagramNode[] = [
        ...[...groups]
            .sort((a, b) => depthOf(a) - depthOf(b))
            .map((group) =>
                createGroupNode({
                    id: group.id,
                    position: { x: group.x ?? 0, y: group.y ?? 0 },
                    width: group.width ?? 240,
                    height: group.height ?? 160,
                    fixedSize: group.width !== undefined || group.frame,
                    icon: group.icon,
                    frame: group.frame,
                    parentId: group.group,
                    title: group.label,
                    color: group.color,
                    description: group.description,
                    transparent: group.transparent,
                    locked: group.locked,
                }),
            ),
        ...nodes.map((node) => {
            if (node.kind === "sequence" && node.sequence) {
                return {
                    ...createSequenceNode(
                        { x: 0, y: 0 },
                        { id: node.id, parentId: node.group, data: node.sequence },
                    ),
                    draggable: !node.locked && !insideLockedGroup(node.group),
                };
            }
            if (node.kind === "shape" || node.kind === "text") {
                return buildDrawnNode(node, !node.locked && !insideLockedGroup(node.group));
            }
            if (node.uml || node.table) {
                const data = createComponentNodeData({
                    title: node.label,
                    description: node.description,
                    icon: node.icon,
                    layout: "vertical",
                    appearance: {
                        ...(node.color ? { preset: node.color } : {}),
                        ...node.style,
                    },
                    locked: node.locked,
                    ...(node.uml ? { umlClass: node.uml } : { dbTable: node.table }),
                });
                return {
                    id: node.id,
                    type: "component" as const,
                    position: { x: 0, y: 0 },
                    ...getRecommendedComponentNodeDimensions(data),
                    ...(node.group ? { parentId: node.group } : {}),
                    draggable: !node.locked && !insideLockedGroup(node.group),
                    data,
                };
            }
            const look = node.layout ?? "stack";
            const frame = node.frame ?? "card";
            const size = node.size ?? "md";
            const data = createComponentNodeData({
                title: node.label,
                description: node.description,
                icon: node.icon,
                layout: nodeLayoutNames[look],
                shape: frame === "plain" ? "none" : frame === "circle" ? "circle" : "rectangle",
                appearance: {
                    ...(node.color ? { preset: node.color } : {}),
                    ...(isBrandedComponentIconName(node.icon)
                        ? { iconBackgroundTransparent: true }
                        : {}),
                    ...(frame === "outline" ? { backgroundTransparent: true } : {}),
                    ...(frame === "dashed"
                        ? { borderStyle: "dashed" as const, borderWidth: 2 as const }
                        : {}),
                    ...(size === "md" ? {} : { iconSize: size, textSize: size }),
                    ...node.style,
                },
                locked: node.locked,
            });
            const sized = sizeFor(
                look,
                size,
                node.label,
                getRecommendedComponentNodeDimensions(data),
                frame,
            );
            return {
                id: node.id,
                type: "component" as const,
                position: { x: 0, y: 0 },
                ...(frame === "circle" && look !== "icon"
                    ? { width: Math.max(sized.width, 136), height: Math.max(sized.width, 136) }
                    : sized),
                ...(node.group ? { parentId: node.group } : {}),
                draggable: !node.locked && !insideLockedGroup(node.group),
                data,
            };
        }),
    ];

    const flowEdges: DiagramEdge[] = edges.map((edge, index) => {
        const arrow = edge.arrow ?? "forward";
        const marker = edgeHeadMarkers[edge.head ?? "closed"];
        // A named relationship sets both ends and the line style, and explicit heads win over it
        const named =
            edge.relationship && edge.relationship in umlRelationships
                ? umlRelationships[edge.relationship as keyof typeof umlRelationships].line
                : edge.relationship && edge.relationship in erdRelationships
                  ? erdRelationships[edge.relationship as keyof typeof erdRelationships].line
                  : undefined;
        const data: Partial<ConnectionEdgeData> = {
            label: edge.label ?? "",
            metadata: edge.metadata ?? "",
            preset: edge.color ?? "default",
            ...(edge.labelColor ? { labelColor: edge.labelColor as `#${string}` } : {}),
            line: {
                ...DEFAULT_CONNECTION_EDGE_DATA.line,
                shape: toLineShape(edge.shape),
                style: named && !edge.line ? named.style : (edge.line ?? "solid"),
                ...(edge.width ? { width: edge.width } : {}),
                ...(edge.lineColor ? { color: edge.lineColor as `#${string}` } : {}),
                startMarker:
                    edge.startHead ??
                    (named && edge.arrow === undefined
                        ? named.startMarker
                        : arrow === "both" || arrow === "back"
                          ? marker
                          : "none"),
                endMarker:
                    edge.endHead ??
                    (named && edge.arrow === undefined
                        ? named.endMarker
                        : arrow === "both" || arrow === "forward"
                          ? marker
                          : "none"),
                ...(edge.fromMultiplicity ? { startMultiplicity: edge.fromMultiplicity } : {}),
                ...(edge.toMultiplicity ? { endMultiplicity: edge.toMultiplicity } : {}),
            },
            animation: {
                ...DEFAULT_CONNECTION_EDGE_DATA.animation,
                enabled: edge.animation ? edge.animation.enabled : edge.animated === true,
                mode: edge.animation?.mode ?? "dash",
                ...(edge.animation?.speed ? { speed: edge.animation.speed } : {}),
                ...(edge.animation?.icon ? { icon: edge.animation.icon } : {}),
                ...(edge.animation?.text ? { text: edge.animation.text } : {}),
                ...(edge.animation?.color ? { color: edge.animation.color as `#${string}` } : {}),
                ...(edge.animation?.background
                    ? { backgroundColor: edge.animation.background as `#${string}` }
                    : {}),
            },
        };
        const columnOf = (id: string, column: string | undefined, side: "left" | "right") => {
            const ids = nodeById.get(id)?.columnIds;
            return column && ids?.has(column) ? columnHandleId(ids.get(column)!, side) : undefined;
        };
        const sourceHandle = columnOf(edge.from, edge.fromColumn, "right");
        const targetHandle = columnOf(edge.to, edge.toColumn, "left");
        return {
            id: `edge-${index + 1}`,
            type: "connection" as const,
            source: edge.from,
            target: edge.to,
            ...(sourceHandle ? { sourceHandle } : {}),
            ...(targetHandle ? { targetHandle } : {}),
            data: createConnectionEdgeData(data),
        };
    });

    const flowIndex = new Map([...groups, ...nodes].map((item) => [item.id, item]));
    let laidOut: { nodes: DiagramNode[]; edges: DiagramEdge[] };
    // On a grid the main direction is the one more lines follow in a straight row or column
    // When no line stays in its row and some change row the diagram reads downward like a tree
    let axis: RouterAxis | undefined;
    if (onGrid) {
        const cellOf = new Map(nodes.map((node) => [node.id, node]));
        let alongRows = 0;
        let alongCols = 0;
        let acrossRows = 0;
        for (const edge of edges) {
            const from = cellOf.get(edge.from);
            const to = cellOf.get(edge.to);
            if (!from || !to) continue;
            if (from.row === to.row) alongRows += 1;
            else {
                acrossRows += 1;
                if (from.col === to.col) alongCols += 1;
            }
        }
        const downward = alongRows === 0 && acrossRows > 0;
        axis = alongCols > alongRows * 2 || downward ? "vertical" : "horizontal";
    }
    if (manual) {
        const placedNodes = flowNodes.map((node) => {
            const box = flowIndex.get(node.id);
            return box
                ? {
                      ...node,
                      position: { x: box.x ?? 0, y: box.y ?? 0 },
                      width: box.width ?? node.width,
                      height: box.height ?? node.height,
                  }
                : node;
        }) as DiagramNode[];
        laidOut = {
            nodes: placedNodes,
            edges: attachEdgeSides(
                placedNodes,
                flowEdges,
                direction === "vertical" ? "vertical" : "horizontal",
            ),
        };
    } else if (onGrid) {
        const cells = new Map(nodes.map((node) => [node.id, { row: node.row!, col: node.col! }]));
        const problems = checkGridCells(flowNodes, cells);
        if (problems.length) throw new ArkoSpecError(problems);
        const placedNodes = layoutOnGrid(flowNodes, flowEdges, cells, spacing ?? "normal");
        laidOut = {
            nodes: placedNodes,
            edges: attachEdgeSides(
                placedNodes,
                flowEdges,
                direction === "vertical" ? "vertical" : "horizontal",
            ),
        };
    } else {
        laidOut = autoLayoutBest(flowNodes, flowEdges, null, {
            direction: direction ?? "auto",
            spacing: spacing ?? "normal",
        });
    }
    // Lines without a chosen shape and step lines are routed around boxes with square corners
    // and a line whose route has no corner is drawn straight
    const autoShaped = new Set(
        edges.flatMap((edge, index) =>
            edge.shape === undefined || edge.shape === "auto" ? [`edge-${index + 1}`] : [],
        ),
    );
    const routedEdges = routeSpecEdges(laidOut.nodes, laidOut.edges, autoShaped, axis);
    const shapedEdges = finishColumnEdges(laidOut.nodes, routedEdges, edges);
    return {
        title: title ?? "Imported diagram",
        viewport: { x: 0, y: 0, zoom: 1 },
        ...syncRelationships({ nodes: laidOut.nodes, edges: shapedEdges }),
    };
}
