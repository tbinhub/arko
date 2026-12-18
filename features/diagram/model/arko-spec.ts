import {
    connectionColorPresets,
    connectionLineStyles,
    type ConnectionColorPreset,
    type ConnectionEdgeData,
} from "@/features/diagram/edges/connection/connection-edge.types";
import { createConnectionEdgeData } from "@/features/diagram/edges/connection/connection-edge.factory";
import {
    CONNECTION_BEND_POINT_LIMIT,
    CONNECTION_LABEL_MAX_LENGTH,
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
    componentColorPresets,
    type ComponentColorPreset,
} from "@/features/diagram/nodes/component/component-node.types";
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
        requests.push({ id: edge.id, source: edge.source, target: edge.target });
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

type SpecNode = {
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
type SpecGroup = { id: string; label: string; group?: string; color?: GroupColor };
type SpecEdge = {
    from: string;
    to: string;
    label?: string;
    color?: ConnectionColorPreset;
    line?: (typeof connectionLineStyles)[number];
    shape?: (typeof specEdgeShapes)[number];
    arrow?: (typeof specEdgeArrows)[number];
    width?: (typeof specEdgeWidths)[number];
    head?: (typeof specEdgeHeads)[number];
    animated?: boolean;
};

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
        check.onlyKeys(where, raw, ["id", "label", "group", "color"]);
        const label = check.text(where, "label", raw.label, {
            required: true,
            max: MAX_TITLE_LENGTH,
        });
        const color = check.choice(where, "color", raw.color, groupColors, groupColorAliases);
        const parent = check.text(where, "group", raw.group, { max: MAX_ID_LENGTH });
        if (label) groups.push({ id, label, group: parent, color });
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
        ]);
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
            required: true,
            max: COMPONENT_TITLE_MAX_LENGTH,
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

        let icon: ComponentIconName = DEFAULT_COMPONENT_ICON;
        if (raw.icon !== undefined && raw.icon !== null) {
            if (typeof raw.icon !== "string" || !raw.icon.trim()) {
                check.add(`${where} field "icon" must be an icon name.`);
            } else {
                const found = resolveIconName(raw.icon);
                if (found.ok) icon = found.name;
                else if (found.reason === "ambiguous") {
                    check.add(
                        `${where} icon "${raw.icon}" fits several icons. Use the exact name, one of ${quoted(found.suggestions.slice(0, 6))}.`,
                    );
                } else {
                    check.add(
                        `${where} icon "${raw.icon}" does not exist.${
                            found.suggestions.length
                                ? ` Did you mean ${quoted(found.suggestions)}?`
                                : ` Pick a name from the icon list.`
                        }`,
                    );
                }
            }
        }
        if (label) {
            nodes.push({
                id,
                label,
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
        if (!used.has(group.id)) {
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
            "color",
            "line",
            "shape",
            "arrow",
            "width",
            "head",
            "animated",
        ]);
        const ends = (["from", "to"] as const).map((field) => {
            const id = check.text(where, field, source[field], {
                required: true,
                max: MAX_ID_LENGTH,
            });
            if (!id) return undefined;
            if (nodeById.has(id)) return id;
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
        const color = check.choice(
            where,
            "color",
            source.color,
            connectionColorPresets,
            nodeColorAliases as Record<string, ConnectionColorPreset>,
        );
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
                label,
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
    const flowNodes: DiagramNode[] = [
        ...[...groups]
            .sort((a, b) => depthOf(a) - depthOf(b))
            .map((group) =>
                createGroupNode({
                    id: group.id,
                    position: { x: 0, y: 0 },
                    width: 240,
                    height: 160,
                    parentId: group.group,
                    title: group.label,
                    color: group.color,
                }),
            ),
        ...nodes.map((node) => {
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
                    ...(frame === "dashed" ? { borderStyle: "dashed" as const } : {}),
                    ...(size === "md" ? {} : { iconSize: size, textSize: size }),
                },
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
                draggable: true,
                data,
            };
        }),
    ];

    const flowEdges: DiagramEdge[] = edges.map((edge, index) => {
        const arrow = edge.arrow ?? "forward";
        const marker = edgeHeadMarkers[edge.head ?? "closed"];
        const data: Partial<ConnectionEdgeData> = {
            label: edge.label ?? "",
            preset: edge.color ?? "default",
            line: {
                ...DEFAULT_CONNECTION_EDGE_DATA.line,
                shape: toLineShape(edge.shape),
                style: edge.line ?? "solid",
                ...(edge.width ? { width: edge.width } : {}),
                startMarker: arrow === "both" || arrow === "back" ? marker : "none",
                endMarker: arrow === "both" || arrow === "forward" ? marker : "none",
            },
            animation: {
                ...DEFAULT_CONNECTION_EDGE_DATA.animation,
                enabled: edge.animated === true,
                mode: "dash",
            },
        };
        return {
            id: `edge-${index + 1}`,
            type: "connection" as const,
            source: edge.from,
            target: edge.to,
            data: createConnectionEdgeData(data),
        };
    });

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
    if (onGrid) {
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
    const shapedEdges = routeSpecEdges(laidOut.nodes, laidOut.edges, autoShaped, axis);
    return {
        title: title ?? "Imported diagram",
        viewport: { x: 0, y: 0, zoom: 1 },
        nodes: laidOut.nodes,
        edges: shapedEdges,
    };
}
