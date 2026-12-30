import type { ConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.types";
import type { ComponentNode } from "@/features/diagram/nodes/component/component-node.types";
import type { GroupNode } from "@/features/diagram/nodes/group/group-node.types";
import type { ShapeNode } from "@/features/diagram/nodes/shape/shape-node.types";
import type { SequenceNode } from "@/features/diagram/nodes/sequence/sequence-node.factory";
import { exportSequenceSpec } from "@/features/diagram/nodes/sequence/sequence-spec";
import { parseColumnHandle } from "@/features/diagram/nodes/erd/table-model";
import type { ArkoFileContent } from "./arko-file";
import { ARKO_SPEC_FORMAT, ARKO_SPEC_VERSION } from "./arko-spec";

type Json = Record<string, unknown>;

// Keeps only the entries that carry a value so the spec stays short
function compact(value: Json): Json {
    return Object.fromEntries(
        Object.entries(value).filter(([, item]) => {
            if (item === undefined || item === null || item === "") return false;
            if (Array.isArray(item)) return item.length > 0;
            return true;
        }),
    );
}

const layoutNames = {
    vertical: "stack",
    horizontal: "inline",
    "text-only": "text",
    "icon-only": "icon",
} as const;

function exportStyle(appearance: ComponentNode["data"]["appearance"]) {
    return compact({
        fill: appearance.backgroundTransparent ? "transparent" : appearance.backgroundColor,
        border: appearance.borderColor,
        borderStyle: appearance.borderStyle,
        borderWidth: appearance.borderWidth,
        shadow: appearance.shadow || undefined,
        textColor: appearance.textColor,
        textSize: appearance.textSize,
        textWeight: appearance.textWeight,
        iconColor: appearance.iconColor,
        iconBackground: appearance.iconBackgroundTransparent
            ? "transparent"
            : appearance.iconBackgroundColor,
        iconSize: appearance.iconSize,
    });
}

function exportGroup(node: GroupNode): Json {
    return compact({
        id: node.id,
        label: node.data.title,
        group: node.parentId,
        color: node.data.color,
        description: node.data.description,
        transparent: node.data.transparent || undefined,
        locked: node.data.locked || undefined,
        icon: node.data.icon ?? undefined,
        frame: node.data.frame || undefined,
        x: Math.round(node.position.x),
        y: Math.round(node.position.y),
        width: Math.round(node.width ?? 240),
        height: Math.round(node.height ?? 160),
    });
}

function exportShape(node: ShapeNode): Json {
    const data = node.data;
    return compact({
        id: node.id,
        kind: data.kind === "text" ? "text" : "shape",
        shape: data.kind === "text" ? undefined : data.kind,
        label: data.text,
        group: node.parentId,
        color: data.preset === "default" ? undefined : data.preset,
        fontSize: data.fontSize,
        align: data.align,
        bold: data.bold || undefined,
        locked: data.locked || undefined,
        style: compact({
            fill: data.backgroundTransparent ? "transparent" : data.backgroundColor,
            border: data.borderColor,
            borderStyle: data.borderStyle,
            borderWidth: data.borderWidth,
            shadow: data.shadow || undefined,
            textColor: data.textColor,
        }),
        x: Math.round(node.position.x),
        y: Math.round(node.position.y),
        width: Math.round(node.width ?? 160),
        height: Math.round(node.height ?? 80),
    });
}

function exportSequence(node: SequenceNode): Json {
    return compact({
        id: node.id,
        kind: "sequence",
        label: node.data.title,
        group: node.parentId,
        locked: node.data.locked || undefined,
        x: Math.round(node.position.x),
        y: Math.round(node.position.y),
        sequence: exportSequenceSpec(node.data),
    });
}

function exportComponent(node: ComponentNode): Json {
    const data = node.data;
    const base = {
        id: node.id,
        label: data.title,
        icon: data.icon,
        group: node.parentId,
        description: data.description,
        color: data.appearance.preset === "default" ? undefined : data.appearance.preset,
        locked: data.locked || undefined,
        style: exportStyle(data.appearance),
        x: Math.round(node.position.x),
        y: Math.round(node.position.y),
        width: Math.round(node.width ?? 160),
        height: Math.round(node.height ?? 90),
    };
    if (data.umlClass) {
        const uml = data.umlClass;
        const member = (row: (typeof uml.fields)[number]) =>
            compact({
                visibility: row.visibility,
                signature: row.signature,
                static: row.static || undefined,
                abstract: row.abstract || undefined,
                modifiers: row.modifiers,
            });
        return compact({
            ...base,
            kind: "class",
            class: compact({
                type: uml.kind === "enumeration" ? "enum" : uml.kind,
                stereotype: uml.stereotype,
                generics: uml.genericParameters,
                values: uml.values,
                fields: uml.fields.map(member),
                methods: uml.methods.map(member),
            }),
        });
    }
    if (data.dbTable) {
        const table = data.dbTable;
        const names = new Map(table.columns.map((column) => [column.id, column.name]));
        return compact({
            ...base,
            kind: "table",
            table: compact({
                columns: table.columns.map((column) =>
                    compact({
                        name: column.name,
                        type: column.type,
                        pk: column.primaryKey || undefined,
                        fk: (column.foreignKey && !column.inferredForeignKey) || undefined,
                        notNull: column.notNull || undefined,
                        unique: column.unique || undefined,
                        default: column.defaultValue,
                        note: column.note,
                        generation: column.generation === "none" ? undefined : column.generation,
                    }),
                ),
                indexes: table.indexes?.map((index) => ({
                    name: index.name,
                    unique: index.kind !== "Index" || undefined,
                    columns: index.parts.map((part) => names.get(part.column) ?? part.column),
                })),
                checks: table.checks?.map((check) => ({
                    name: check.name,
                    expression: check.expression,
                })),
            }),
        });
    }
    const frame = data.shape === "none" ? "plain" : data.shape === "circle" ? "circle" : "card";
    return compact({
        ...base,
        layout: layoutNames[data.layout as keyof typeof layoutNames],
        frame: frame === "card" ? undefined : frame,
    });
}

function exportEdge(edge: ConnectionEdge, nodes: Map<string, ComponentNode>): Json {
    const data = edge.data;
    const line = data.line;
    const sourceColumn = parseColumnHandle(edge.sourceHandle)?.columnId;
    const targetColumn = parseColumnHandle(edge.targetHandle)?.columnId;
    const columnName = (nodeId: string, id: string | undefined) =>
        id
            ? nodes.get(nodeId)?.data.dbTable?.columns.find((column) => column.id === id)?.name
            : undefined;
    const key = data.foreignKey;
    // A foreign key Arko works out itself needs no line ends in the spec
    const inferred = Boolean(key?.automatic);
    const animation = data.animation;
    return compact({
        from: edge.source,
        to: edge.target,
        label: data.label,
        labelColor: data.labelColor,
        metadata: data.metadata,
        color: line.color ?? (data.preset === "default" ? undefined : data.preset),
        line: line.style === "solid" ? undefined : line.style,
        shape: line.shape === "smooth-step" ? "step" : line.shape,
        width: line.width === 2 ? undefined : line.width,
        startHead: inferred ? undefined : line.startMarker,
        endHead: inferred ? undefined : line.endMarker,
        fromMultiplicity: line.startMultiplicity,
        toMultiplicity: line.endMultiplicity,
        fromColumn: columnName(edge.source, sourceColumn),
        toColumn: columnName(edge.target, targetColumn),
        onDelete: key?.onDelete,
        onUpdate: key?.onUpdate,
        animation: animation.enabled
            ? compact({
                  enabled: true,
                  mode: animation.mode,
                  speed: animation.speed,
                  icon: animation.mode === "icon" ? animation.icon : undefined,
                  text: animation.mode === "text" ? animation.text : undefined,
                  color: animation.color,
                  background: animation.backgroundColor,
              })
            : undefined,
    });
}

// Turns a full diagram back into the short format with every place and size written out
// so the same spec builds the same picture and an agent can change one part and send it back
export function documentToSpec(content: ArkoFileContent): Json {
    const components = new Map<string, ComponentNode>();
    for (const node of content.nodes) {
        if (node.type === "component") components.set(node.id, node);
    }
    return {
        format: ARKO_SPEC_FORMAT,
        version: ARKO_SPEC_VERSION,
        title: content.title,
        groups: content.nodes.flatMap((node) => (node.type === "group" ? [exportGroup(node)] : [])),
        nodes: content.nodes.flatMap((node) =>
            node.type === "component"
                ? [exportComponent(node)]
                : node.type === "shape"
                  ? [exportShape(node)]
                  : node.type === "sequence"
                    ? [exportSequence(node)]
                    : [],
        ),
        edges: content.edges.map((edge) => exportEdge(edge, components)),
    };
}
