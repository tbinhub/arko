import {
    connectionColorPresets,
    connectionLineStyles,
} from "@/features/diagram/edges/connection/connection-edge.types";
import { buildGuideText } from "@/features/diagram/model/agent-docs";
import { parseArkoFile, serializeArkoFile } from "@/features/diagram/model/arko-file";
import {
    ARKO_SPEC_FORMAT,
    ARKO_SPEC_MAX_EDGES,
    ARKO_SPEC_MAX_NODES,
    ARKO_SPEC_VERSION,
    ArkoSpecError,
    buildDiagramFromSpec,
    specAlignments,
    specDirections,
    specEdgeAnimationModes,
    specEdgeAnimationSpeeds,
    specEdgeArrows,
    specEdgeHeads,
    specEdgeMarkers,
    specEdgeMultiplicities,
    specEdgeShapes,
    specEdgeWidths,
    specFontSizes,
    specNodeFrames,
    specNodeKinds,
    specNodeLayouts,
    specNodeSizes,
    specRelationships,
    specShapes,
    specSpacings,
    specStyleKeys,
} from "@/features/diagram/model/arko-spec";
import { documentToSpec } from "@/features/diagram/model/arko-spec-export";
import { countEdgeCrossings } from "@/features/diagram/model/auto-layout";
import { traceDependencies } from "@/features/diagram/model/dependency-trace";
import { getIconCatalog, suggestIcons } from "@/features/diagram/model/icon-catalog";
import type { ArkoFileContent } from "@/features/diagram/model/arko-file";
import { componentColorPresets } from "@/features/diagram/nodes/component/component-node.types";
import { groupColors } from "@/features/diagram/nodes/group/group-node.colors";
import { actions, generationModes } from "@/features/diagram/nodes/erd/constraints";
import { classKinds, memberVisibilities } from "@/features/diagram/nodes/uml/class-model";
import {
    fragmentKinds,
    messageKinds,
    participantShapes,
    SEQUENCE_MAX_PARTICIPANTS,
    SEQUENCE_MAX_STEPS,
    splittableFragments,
} from "@/features/diagram/nodes/sequence/sequence-model";
import { createDiagramDocument } from "@/features/diagram/model/templates";
import { buildOpenLink, readOpenLink } from "./link";

export const MAX_INPUT_CHARS = 2_000_000;

type Json = Record<string, unknown>;
export type ToolContext = { origin: string };
export type ToolResult = { ok: boolean; data: Json };

function isRecord(value: unknown): value is Json {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Reads a diagram given as a spec object, as the text of a .arko file or as an open link
function readSource(args: Json): { content: ArkoFileContent } | { error: string[] } {
    try {
        if (isRecord(args.spec)) return { content: buildDiagramFromSpec(args.spec) };
        if (typeof args.file === "string") {
            if (args.file.length > MAX_INPUT_CHARS) return { error: ["The file is too large."] };
            return { content: parseArkoFile(args.file) };
        }
        if (typeof args.link === "string") {
            const text = readOpenLink(args.link);
            if (!text) return { error: ["The link has no diagram in it."] };
            return { content: parseArkoFile(text) };
        }
        return { error: [`Give "spec", "file" or "link".`] };
    } catch (error) {
        if (error instanceof ArkoSpecError) return { error: error.problems };
        return {
            error: [error instanceof Error ? error.message : "The diagram could not be read."],
        };
    }
}

function stats(content: ArkoFileContent) {
    return {
        title: content.title,
        nodes: content.nodes.filter((node) => node.type !== "group").length,
        groups: content.nodes.filter((node) => node.type === "group").length,
        edges: content.edges.length,
    };
}

// Things that make a finished diagram hard to read, found on the built result
function review(content: ArkoFileContent) {
    const warnings: string[] = [];
    const crossings = countEdgeCrossings(content.nodes, content.edges);
    if (crossings > 0) {
        warnings.push(
            `${crossings} pair${crossings === 1 ? "" : "s"} of lines cross. Move nodes next to what they connect to, or merge lines.`,
        );
    }
    const counts = new Map<string, number>();
    for (const edge of content.edges) {
        counts.set(edge.source, (counts.get(edge.source) ?? 0) + 1);
        counts.set(edge.target, (counts.get(edge.target) ?? 0) + 1);
    }
    const busy = [...counts].filter(([, count]) => count > 5).map(([id]) => id);
    if (busy.length) {
        warnings.push(
            `These nodes have more than five lines and may look cluttered: ${busy.join(", ")}.`,
        );
    }
    const wordy = content.edges.filter((edge) => edge.data.label.trim().split(/\s+/).length > 3);
    if (wordy.length) {
        warnings.push(
            `${wordy.length} line label${wordy.length === 1 ? " has" : "s have"} more than three words.`,
        );
    }
    const nodes = content.nodes.filter((node) => node.type !== "group");
    if (nodes.length > 12 && !content.nodes.some((node) => node.type === "group")) {
        warnings.push("More than twelve nodes and no groups. Group nodes that share a boundary.");
    }
    return { crossings, warnings };
}

function catalog() {
    const icons = getIconCatalog();
    return {
        spec: { format: ARKO_SPEC_FORMAT, version: ARKO_SPEC_VERSION },
        limits: { nodes: ARKO_SPEC_MAX_NODES, edges: ARKO_SPEC_MAX_EDGES },
        diagram: { direction: specDirections, spacing: specSpacings },
        nodes: {
            kinds: specNodeKinds,
            layouts: specNodeLayouts,
            frames: specNodeFrames,
            sizes: specNodeSizes,
            colors: componentColorPresets,
            styleKeys: specStyleKeys,
            shapes: specShapes,
            fontSizes: specFontSizes,
            alignments: specAlignments,
        },
        sequence: {
            participantShapes,
            messageTypes: messageKinds,
            fragments: fragmentKinds,
            splittableFragments,
            limits: { participants: SEQUENCE_MAX_PARTICIPANTS, rows: SEQUENCE_MAX_STEPS },
        },
        groups: { colors: groupColors },
        edges: {
            lineStyles: connectionLineStyles,
            shapes: specEdgeShapes,
            arrows: specEdgeArrows,
            widths: specEdgeWidths,
            heads: specEdgeHeads,
            markers: specEdgeMarkers,
            multiplicities: specEdgeMultiplicities,
            relationships: specRelationships,
            colors: connectionColorPresets,
            animation: { modes: specEdgeAnimationModes, speeds: specEdgeAnimationSpeeds },
        },
        uml: { classTypes: [...classKinds], visibilities: memberVisibilities.map((v) => v.symbol) },
        erd: { generation: generationModes, foreignKeyActions: actions },
        placement: [
            "grid: give every node row and col, whole or half numbers",
            "pixels: give every node x and y and every group x, y, width and height",
            "auto: give neither and Arko lays the diagram out",
        ],
        icons: icons.map((group) => ({
            id: group.id,
            label: group.label,
            count: group.icons.length,
        })),
        workflow: [
            "1 call arko_guide once for the rules of a good diagram",
            "2 call arko_icons to find icon names, never guess a name",
            "3 write the spec, then call arko_check until it has no problems",
            "4 call arko_create and give the user the link",
            "5 to change an existing diagram call arko_read, edit the spec and call arko_create again",
        ],
    };
}

function iconSearch(args: Json) {
    const limit =
        typeof args.limit === "number" ? Math.min(Math.max(Math.floor(args.limit), 1), 100) : 20;
    const groups = getIconCatalog();
    if (typeof args.group === "string") {
        const group = groups.find((item) => item.id === args.group || item.label === args.group);
        if (!group) {
            return {
                ok: false,
                data: { error: `No icon group "${args.group}".`, groups: groups.map((g) => g.id) },
            };
        }
        return {
            ok: true,
            data: {
                group: group.id,
                icons: group.icons.slice(0, limit),
                total: group.icons.length,
            },
        };
    }
    if (typeof args.query !== "string" || !args.query.trim()) {
        return {
            ok: true,
            data: {
                groups: groups.map((g) => ({ id: g.id, label: g.label, count: g.icons.length })),
            },
        };
    }
    const query = args.query.trim().toLowerCase();
    const flat = groups.flatMap((group) =>
        group.icons.map((icon) => ({ ...icon, group: group.id })),
    );
    const direct = flat.filter(
        (icon) =>
            icon.name.toLowerCase().includes(query) || icon.label.toLowerCase().includes(query),
    );
    const near = suggestIcons(query, limit).flatMap((name) =>
        flat.filter((icon) => icon.name === name),
    );
    const merged = [...new Map([...direct, ...near].map((icon) => [icon.name, icon])).values()];
    return {
        ok: true,
        data: { query: args.query, icons: merged.slice(0, limit), total: merged.length },
    };
}

const sourceProperties = {
    spec: { type: "object", description: "A spec in the arko-spec format." },
    file: { type: "string", description: "The text of a .arko file." },
    link: { type: "string", description: "A link made by arko_create." },
};

export const tools = [
    {
        name: "arko_guide",
        title: "Arko drawing guide",
        description:
            "Returns the rules for drawing a clear diagram in Arko and the full spec format with examples. Read it once before writing a spec.",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
        run: (): ToolResult => ({ ok: true, data: { guide: buildGuideText() } }),
    },
    {
        name: "arko_catalog",
        title: "Everything Arko can draw",
        description:
            "Lists every option the spec accepts: node kinds, layouts, frames, colors, shapes, line styles, arrow heads, relationships, animations, UML and database table options, limits and the recommended workflow.",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
        run: (): ToolResult => ({ ok: true, data: catalog() }),
    },
    {
        name: "arko_icons",
        title: "Find Arko icons",
        description:
            "Searches the icon library by words such as 'postgres' or 'queue'. Without arguments it lists the icon groups, and with group it lists the icons of one group. Icon names must be copied exactly.",
        inputSchema: {
            type: "object",
            properties: {
                query: { type: "string", description: "Words to search for." },
                group: { type: "string", description: "A group id from the list of groups." },
                limit: { type: "number", description: "Most icons to return, 1 to 100." },
            },
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
        run: (args: Json): ToolResult => iconSearch(args),
    },
    {
        name: "arko_check",
        title: "Check a spec",
        description:
            "Checks a spec without saving anything. Returns every problem with its place and a fix hint, and when the spec is valid, warnings about crossing lines or cluttered nodes. Call it until it has no problems.",
        inputSchema: {
            type: "object",
            properties: { spec: sourceProperties.spec },
            required: ["spec"],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
        run: (args: Json): ToolResult => {
            const source = readSource({ spec: args.spec });
            if ("error" in source)
                return { ok: false, data: { valid: false, problems: source.error } };
            const { crossings, warnings } = review(source.content);
            return {
                ok: true,
                data: { valid: true, ...stats(source.content), crossings, warnings },
            };
        },
    },
    {
        name: "arko_create",
        title: "Create a diagram",
        description:
            "Builds a diagram from a spec, lays it out and returns a link that opens it in Arko. The same spec always gives the same diagram. Set includeFile to also get the .arko file text to save to disk.",
        inputSchema: {
            type: "object",
            properties: {
                spec: sourceProperties.spec,
                includeFile: { type: "boolean", description: "Also return the .arko file text." },
            },
            required: ["spec"],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
        run: (args: Json, context: ToolContext): ToolResult => {
            const source = readSource({ spec: args.spec });
            if ("error" in source)
                return { ok: false, data: { created: false, problems: source.error } };
            const { crossings, warnings } = review(source.content);
            const text = JSON.stringify(args.spec);
            const link = buildOpenLink(context.origin, text);
            const file = serializeArkoFile({
                ...createDiagramDocument("mcp"),
                ...source.content,
            });
            return {
                ok: true,
                data: {
                    created: true,
                    ...stats(source.content),
                    link,
                    ...(link
                        ? {}
                        : {
                              note: "The diagram is too large for a link. Save the file and import it in Arko.",
                          }),
                    crossings,
                    warnings,
                    ...(args.includeFile === true || !link ? { file } : {}),
                },
            };
        },
    },
    {
        name: "arko_read",
        title: "Read a diagram as a spec",
        description:
            "Turns a .arko file or an Arko link back into a spec with every place and size written out. Edit that spec and send it to arko_create to change a diagram without redrawing it.",
        inputSchema: {
            type: "object",
            properties: { file: sourceProperties.file, link: sourceProperties.link },
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
        run: (args: Json): ToolResult => {
            const source = readSource({ file: args.file, link: args.link });
            if ("error" in source) return { ok: false, data: { problems: source.error } };
            return {
                ok: true,
                data: { ...stats(source.content), spec: documentToSpec(source.content) },
            };
        },
    },
    {
        name: "arko_trace",
        title: "Trace dependencies",
        description:
            "Follows the lines of a diagram from one node. Returns the nodes it reaches (downstream) and the nodes that reach it (upstream), so you can answer what breaks if this node fails.",
        inputSchema: {
            type: "object",
            properties: {
                ...sourceProperties,
                node: { type: "string", description: "A node id." },
            },
            required: ["node"],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
        run: (args: Json): ToolResult => {
            const source = readSource(args);
            if ("error" in source) return { ok: false, data: { problems: source.error } };
            const { content } = source;
            const node = content.nodes.find(
                (item) => item.id === args.node && item.type !== "group",
            );
            if (!node) {
                return {
                    ok: false,
                    data: {
                        problems: [`There is no node "${String(args.node)}".`],
                        nodes: content.nodes
                            .filter((item) => item.type !== "group")
                            .map((item) => item.id),
                    },
                };
            }
            const trace = traceDependencies(content.edges, node.id);
            const name = (id: string) => {
                const item = content.nodes.find((entry) => entry.id === id);
                if (!item) return id;
                return { id, label: item.type === "shape" ? item.data.text : item.data.title };
            };
            return {
                ok: true,
                data: {
                    node: node.id,
                    upstream: [...trace.upstream].map(name),
                    downstream: [...trace.downstream].map(name),
                    lines: content.edges
                        .filter((edge) => trace.edgeIds.has(edge.id))
                        .map((edge) => ({
                            from: edge.source,
                            to: edge.target,
                            label: edge.data.label,
                        })),
                },
            };
        },
    },
] as const;

export type Tool = (typeof tools)[number];
