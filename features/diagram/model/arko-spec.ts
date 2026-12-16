import {
    connectionColorPresets,
    connectionLineStyles,
    type ConnectionColorPreset,
    type ConnectionEdgeData,
} from "@/features/diagram/edges/connection/connection-edge.types";
import { createConnectionEdgeData } from "@/features/diagram/edges/connection/connection-edge.factory";
import {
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
import { autoLayoutBest } from "./auto-layout";
import type { ArkoFileContent } from "./arko-file";
import { resolveIconName } from "./icon-catalog";
import type { DiagramEdge, DiagramNode } from "./types";

export const ARKO_SPEC_FORMAT = "arko-spec";
export const ARKO_SPEC_VERSION = 1;
export const ARKO_SPEC_MAX_NODES = 400;
export const ARKO_SPEC_MAX_EDGES = 1000;

const MAX_ID_LENGTH = 64;
const MAX_TITLE_LENGTH = 80;

export const specDirections = ["auto", "horizontal", "vertical"] as const;
export const specSpacings = ["compact", "normal", "spacious"] as const;
export const specEdgeShapes = ["bezier", "straight", "step"] as const;
export const specEdgeArrows = ["forward", "back", "both", "none"] as const;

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
        check.onlyKeys(where, raw, ["id", "label", "icon", "group", "color", "description"]);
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
        if (label) nodes.push({ id, label, icon, description, group: parent, color });
    });

    // Every group reference must point to a group and nesting must not loop
    const groupById = new Map(groups.map((group) => [group.id, group]));
    const checkParent = (where: string, parent: string | undefined) => {
        if (!parent) return;
        if (groupById.has(parent)) return;
        if (seen.has(parent)) {
            check.add(`${where} uses "${parent}" as its group but that is a node and not a group.`);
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
            const data = createComponentNodeData({
                title: node.label,
                description: node.description,
                icon: node.icon,
                layout: "vertical",
                appearance: {
                    ...(node.color ? { preset: node.color } : {}),
                    ...(isBrandedComponentIconName(node.icon)
                        ? { iconBackgroundTransparent: true }
                        : {}),
                },
            });
            return {
                id: node.id,
                type: "component" as const,
                position: { x: 0, y: 0 },
                ...getRecommendedComponentNodeDimensions(data),
                ...(node.group ? { parentId: node.group } : {}),
                draggable: true,
                data,
            };
        }),
    ];

    const flowEdges: DiagramEdge[] = edges.map((edge, index) => {
        const arrow = edge.arrow ?? "forward";
        const data: Partial<ConnectionEdgeData> = {
            label: edge.label ?? "",
            preset: edge.color ?? "default",
            line: {
                ...DEFAULT_CONNECTION_EDGE_DATA.line,
                shape: edge.shape === "step" ? "smooth-step" : (edge.shape ?? "bezier"),
                style: edge.line ?? "solid",
                startMarker: arrow === "both" || arrow === "back" ? "arrow-closed" : "none",
                endMarker: arrow === "both" || arrow === "forward" ? "arrow-closed" : "none",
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

    const laidOut = autoLayoutBest(flowNodes, flowEdges, null, {
        direction: direction ?? "auto",
        spacing: spacing ?? "normal",
    });
    return {
        title: title ?? "Imported diagram",
        viewport: { x: 0, y: 0, zoom: 1 },
        nodes: laidOut.nodes,
        edges: laidOut.edges,
    };
}
