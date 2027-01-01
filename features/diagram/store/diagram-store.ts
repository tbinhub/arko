import {
    DEFAULT_FRAME_TITLE,
    FRAME_SIZE,
} from "@/features/diagram/nodes/group/group-node.constants";
import type { ComponentIconName } from "@/features/diagram/nodes/component/component-icon-names";
import { COMPONENT_DESCRIPTION_MAX_LENGTH } from "@/features/diagram/nodes/component/component-node.constants";
import type { Connection, EdgeChangeset, NodeChangeset, Viewport } from "@xyflow/react";
import { nanoid } from "nanoid";
import { createStore } from "zustand/vanilla";
import {
    createConnectionEdge,
    normalizeConnectionEdgeData,
} from "@/features/diagram/edges/connection/connection-edge.factory";
import type { ConnectionEdgeData } from "@/features/diagram/edges/connection/connection-edge.types";
import type { DiagramDocument, DiagramEdge, DiagramNode } from "@/features/diagram/model/types";
import { normalizeDiagramNode } from "@/features/diagram/model/normalize-diagram-node";
import {
    createComponentNode,
    createComponentNodeData,
    normalizeComponentNodeData,
} from "@/features/diagram/nodes/component/component-node.factory";
import {
    findQuickAddSlot,
    oppositeSide,
    type QuickAddSide,
} from "@/features/diagram/nodes/component/quick-add";
import {
    autoLayoutBest,
    countEdgeCrossings,
    getAutoLayoutScope,
    type AutoLayoutDirection,
    type AutoLayoutSpacing,
} from "@/features/diagram/model/auto-layout";
import {
    getMinimumComponentNodeDimensions,
    getRecommendedComponentNodeDimensions,
    getUpdatedComponentHeight,
} from "@/features/diagram/nodes/component/component-node-sizing";
import type {
    ComponentNodeAppearance,
    ComponentNode,
    ComponentNodeData,
    ComponentNodeLayout,
} from "@/features/diagram/nodes/component/component-node.types";
import type { GroupColor } from "@/features/diagram/nodes/group/group-node.colors";
import { createGroupNode } from "@/features/diagram/nodes/group/group-node.factory";
import {
    createShapeNode,
    normalizeShapeNodeData,
} from "@/features/diagram/nodes/shape/shape-node.factory";
import { parseColumnHandle } from "@/features/diagram/nodes/erd/table-model";
import { columnHandleId } from "../nodes/erd/table-model";
import {
    canConnect,
    reverseKey,
    tableOf,
    inferForeignKey,
    syncRelationships,
} from "@/features/diagram/nodes/erd/table-relationship";
import { createSequenceNode } from "@/features/diagram/nodes/sequence/sequence-node.factory";
import {
    normalizeSequenceData,
    removeSteps,
    removeParticipant,
    removeStep,
    type SequenceNodeData,
} from "@/features/diagram/nodes/sequence/sequence-model";
import { layoutSequence } from "@/features/diagram/nodes/sequence/sequence-layout";
import type { ShapeKind } from "@/features/diagram/nodes/shape/shape-node.constants";
import type { ShapeNodeData } from "@/features/diagram/nodes/shape/shape-node.types";
import {
    collectDescendantIds,
    fitGroupsToChildren,
    getAbsolutePosition,
    getGroupableSelection,
    getGroupsNotEnclosedBy,
    type FlowRect,
    groupNodes,
    ungroupNodes,
} from "@/features/diagram/nodes/group/group-selection";

type GraphSnapshot = Pick<DiagramDocument, "nodes" | "edges">;

// A line whose two ends move by the same amount moves its bend points along with them
// so dragging a group or a selection keeps the shape of every line inside it
// An icon on its own takes the exact size the icon size setting asks for
function resizesToIcon(node: ComponentNode, data: ComponentNodeData) {
    return (
        data.layout === "icon-only" &&
        node.data.layout === "icon-only" &&
        node.data.appearance.iconSize !== data.appearance.iconSize
    );
}

export function carryBendPoints(
    before: readonly DiagramNode[],
    after: readonly DiagramNode[],
    edges: DiagramEdge[],
): DiagramEdge[] {
    if (!edges.some((edge) => edge.data?.line?.bendPoints?.length)) return edges;
    const beforeById = new Map(before.map((node) => [node.id, node]));
    const afterById = new Map(after.map((node) => [node.id, node]));
    const shiftOf = (id: string) => {
        const old = beforeById.get(id);
        const next = afterById.get(id);
        if (!old || !next) return undefined;
        const from = getAbsolutePosition(old, beforeById);
        const to = getAbsolutePosition(next, afterById);
        return { x: to.x - from.x, y: to.y - from.y };
    };
    let changed = false;
    const carried = edges.map((edge) => {
        const bendPoints = edge.data?.line?.bendPoints;
        if (!edge.data || !bendPoints?.length) return edge;
        const source = shiftOf(edge.source);
        const target = shiftOf(edge.target);
        if (!source || !target) return edge;
        if (source.x !== target.x || source.y !== target.y) return edge;
        if (source.x === 0 && source.y === 0) return edge;
        changed = true;
        return {
            ...edge,
            data: {
                ...edge.data,
                line: {
                    ...edge.data.line,
                    bendPoints: bendPoints.map((point) => ({
                        ...point,
                        x: point.x + source.x,
                        y: point.y + source.y,
                    })),
                },
            },
        };
    });
    return changed ? carried : edges;
}
export type DiagramSelectionSnapshot = GraphSnapshot & {
    // Root node id -> the group it was copied from. Pasting back into the same document
    // keeps the copy in that group, like design tools do.
    origins?: Record<string, string>;
};
export type ComponentNodeAlignment =
    | "left"
    | "horizontal-center"
    | "right"
    | "top"
    | "vertical-center"
    | "bottom"
    | "distribute-horizontal"
    | "distribute-vertical";
// A participant or a step picked inside a sequence block
export type SelectedSequencePart = {
    nodeId: string;
    kind: "participant" | "step";
    id: string;
    // The other end when a run of steps is picked
    endId?: string;
};

export type ComponentNodeLayerMove = "forward" | "backward" | "front" | "back";

type DiagramEditorState = {
    document: DiagramDocument;
    revision: number;
    /** Bumped by every auto layout so the canvas can bring the result into view. */
    layoutRun: number;
    /** Ids the last auto layout arranged, or null when it arranged everything. */
    layoutScope: string[] | null;
    selectedNodeIds: string[];
    selectedEdgeIds: string[];
    /** A freshly placed text box asks to open for typing; its node consumes the request. */
    shapeEditRequest: string | null;
    selectedSequencePart: SelectedSequencePart | null;
    /** A sequence whose Mermaid code was asked for; the code editor consumes the request. */
    sequenceCodeNodeId: string | null;
    past: GraphSnapshot[];
    future: GraphSnapshot[];
    onNodesChange: (changes: NodeChangeset<DiagramNode>) => void;
    onEdgesChange: (changes: EdgeChangeset<DiagramEdge>) => void;
    connect: (connection: Connection) => void;
    updateConnectionEdge: (edgeId: string, data: ConnectionEdgeData) => void;
    selectConnectionEdge: (edgeId: string) => void;
    reverseConnectionEdge: (edgeId: string) => void;
    reconnectConnectionEdge: (edgeId: string, connection: Connection) => void;
    deleteEdge: (edgeId: string) => void;
    addComponentNode: (data: ComponentNodeData, position: { x: number; y: number }) => string;
    updateComponentNode: (nodeId: string, data: ComponentNodeData) => void;
    placeNode: (nodeId: string, position: { x: number; y: number }) => void;
    addShapeNode: (kind: ShapeKind, position: { x: number; y: number }) => string;
    updateShapeNode: (nodeId: string, patch: Partial<ShapeNodeData>) => void;
    requestShapeEdit: (nodeId: string | null) => void;
    addSequenceNode: (position: { x: number; y: number }) => string;
    addFrameNode: (position: { x: number; y: number }) => string;
    updateSequenceNode: (
        nodeId: string,
        change: (data: SequenceNodeData) => SequenceNodeData,
    ) => void;
    selectSequencePart: (part: SelectedSequencePart | null) => void;
    deleteSelectedPart: () => boolean;
    openSequenceCode: (nodeId: string | null) => void;
    updateSelectedComponentAppearance: (patch: Partial<ComponentNodeAppearance>) => void;
    alignSelectedComponents: (alignment: ComponentNodeAlignment) => void;
    autoLayout: (options?: {
        direction?: AutoLayoutDirection | "auto";
        spacing?: AutoLayoutSpacing;
    }) => { before: number; after: number } | null;
    setComponentNodeLayout: (nodeId: string, layout: ComponentNodeLayout) => void;
    fitComponentNode: (nodeId: string) => void;
    moveComponentNodeLayer: (nodeId: string, move: ComponentNodeLayerMove) => void;
    toggleComponentNodeLock: (nodeId: string) => void;
    duplicateComponentNode: (nodeId: string) => string | null;
    addConnectedNode: (sourceId: string, side: QuickAddSide) => string | null;
    getSelectionSnapshot: () => DiagramSelectionSnapshot | null;
    pasteSelection: (
        snapshot: DiagramSelectionSnapshot,
        offset?: { x: number; y: number },
    ) => string[];
    duplicateSelection: () => string[];
    canGroupSelection: () => boolean;
    groupSelection: () => string | null;
    ungroupSelection: () => string[];
    renameGroup: (groupId: string, title: string) => void;
    beginGroupResize: (groupId: string) => void;
    fitGroup: (groupId: string) => void;
    setGroupTransparent: (groupId: string, transparent: boolean) => void;
    setGroupDescription: (groupId: string, description: string) => void;
    setGroupColor: (groupId: string, color: GroupColor) => void;
    setGroupIcon: (groupId: string, icon: ComponentIconName | null) => void;
    finishMarqueeSelection: (marquee: FlowRect) => void;
    deleteNode: (nodeId: string) => void;
    selectComponentNode: (nodeId: string) => void;
    setSelection: (nodeIds: string[], edgeIds: string[]) => void;
    selectAll: () => void;
    clearSelection: () => void;
    deleteSelection: () => void;
    beginTransaction: () => void;
    setTitle: (title: string) => void;
    setViewport: (viewport: Viewport) => void;
    undo: () => void;
    redo: () => void;
};

export type DiagramStore = ReturnType<typeof createDiagramStore>;

// Every change makes new objects and never edits old ones
// A history step can therefore point at the same nodes instead of copying the whole diagram
function snapshotGraph({ nodes, edges }: GraphSnapshot): GraphSnapshot {
    return { nodes, edges };
}

// An item that already has the wanted state stays the same object so it is not drawn again
function withSelected<Item extends DiagramNode | DiagramDocument["edges"][number]>(
    item: Item,
    selected: boolean,
): Item {
    return Boolean(item.selected) === selected ? item : { ...item, selected };
}

function keyForConnection(
    nodes: DiagramNode[],
    link: Pick<
        DiagramDocument["edges"][number],
        "source" | "target" | "sourceHandle" | "targetHandle"
    >,
) {
    const a = tableOf(nodes.find((n) => n.id === link.source)),
        b = tableOf(nodes.find((n) => n.id === link.target));
    return a && b ? inferForeignKey(a, b, link) : undefined;
}
function withGraph(
    document: DiagramDocument,
    graph: GraphSnapshot,
    { fit = true, tableChanged }: { fit?: boolean; tableChanged?: boolean } = {},
): DiagramDocument {
    if (
        tableChanged ||
        graph.edges.length !== document.edges.length ||
        graph.edges.some((e, i) => e.data.foreignKey !== document.edges[i]?.data.foreignKey)
    )
        graph = syncRelationships(graph);
    return {
        ...document,
        ...graph,
        nodes: fit ? fitGroupsToChildren(graph.nodes) : graph.nodes,
        updatedAt: new Date().toISOString(),
    };
}

function getAbsoluteNodePosition(node: DiagramNode, nodesById: ReadonlyMap<string, DiagramNode>) {
    const position = { ...node.position };
    let parentId = node.parentId;

    while (parentId) {
        const parent = nodesById.get(parentId);
        if (!parent) break;
        position.x += parent.position.x;
        position.y += parent.position.y;
        parentId = parent.parentId;
    }

    return position;
}

function cloneNodeForPaste(
    source: DiagramNode,
    nodeIdMap: ReadonlyMap<string, string>,
    offset: { x: number; y: number },
): DiagramNode | null {
    const normalized = normalizeDiagramNode(source);
    if (!normalized) return null;

    const parentId = normalized.parentId ? nodeIdMap.get(normalized.parentId) : undefined;
    const position = parentId
        ? normalized.position
        : { x: normalized.position.x + offset.x, y: normalized.position.y + offset.y };
    const id = nodeIdMap.get(normalized.id)!;

    if (normalized.type === "component") {
        const base = createComponentNode(position, normalized.data);
        return {
            ...base,
            id,
            width: normalized.width ?? base.width,
            height: normalized.height ?? base.height,
            parentId,
            selected: !parentId,
        };
    }

    if (normalized.type === "shape") {
        return {
            ...createShapeNode(normalized.data.kind, position, {
                id,
                width: normalized.width,
                height: normalized.height,
                parentId,
                data: normalized.data,
            }),
            selected: !parentId,
        };
    }

    if (normalized.type === "sequence") {
        return {
            ...createSequenceNode(position, { id, parentId, data: normalized.data }),
            selected: !parentId,
        };
    }

    return {
        ...createGroupNode({
            position,
            width: normalized.width!,
            height: normalized.height!,
            parentId,
            title: normalized.data.title,
            description: normalized.data.description,
            color: normalized.data.color,
            transparent: normalized.data.transparent,
            fixedSize: normalized.data.fixedSize,
            locked: normalized.data.locked,
        }),
        id,
        selected: !parentId,
    };
}

export function createDiagramStore(initialDocument: DiagramDocument) {
    return createStore<DiagramEditorState>()((set, get) => ({
        document: structuredClone({ ...initialDocument, ...syncRelationships(initialDocument) }),
        revision: 0,
        layoutRun: 0,
        layoutScope: null,
        selectedNodeIds: [],
        selectedEdgeIds: [],
        shapeEditRequest: null,
        selectedSequencePart: null,
        sequenceCodeNodeId: null,
        past: [],
        future: [],

        onNodesChange: (changes) => {
            const persistent = changes
                .toArray()
                .some(
                    (change) =>
                        ["position", "add", "remove", "replace"].includes(change.type) ||
                        (change.type === "dimensions" && change.resizing === false),
                );
            set((state) => {
                const applied = changes.applyTo(state.document.nodes);
                const fitted = fitGroupsToChildren(applied);
                const graph = {
                    nodes: fitted,
                    edges: carryBendPoints(state.document.nodes, fitted, state.document.edges),
                };
                const changed = persistent || fitted !== applied;
                return {
                    document: changed
                        ? withGraph(state.document, graph, { fit: false })
                        : { ...state.document, ...graph },
                    revision: changed ? state.revision + 1 : state.revision,
                };
            });
        },

        onEdgesChange: (changes) => {
            const persistent = changes
                .toArray()
                .some(({ type }) => ["add", "remove", "replace"].includes(type));
            set((state) => {
                const graph = {
                    nodes: state.document.nodes,
                    edges: changes.applyTo(state.document.edges),
                };
                return {
                    document: persistent
                        ? withGraph(state.document, graph)
                        : { ...state.document, ...graph },
                    revision: persistent ? state.revision + 1 : state.revision,
                };
            });
        },

        connect: (connection) => {
            if (
                !connection.source ||
                !connection.target ||
                !canConnect(get().document.nodes, connection)
            ) {
                return;
            }

            get().beginTransaction();
            set((state) => {
                const edge = createConnectionEdge(connection);
                edge.data.foreignKey = keyForConnection(state.document.nodes, edge);
                return {
                    document: withGraph(state.document, {
                        nodes: state.document.nodes,
                        edges: [...state.document.edges, edge],
                    }),
                    revision: state.revision + 1,
                };
            });
        },

        updateConnectionEdge: (edgeId, data) => {
            if (!get().document.edges.some((edge) => edge.id === edgeId)) return;
            const normalizedData = normalizeConnectionEdgeData(data);
            const pair = normalizedData.foreignKey?.pairs[0];
            const previous = get().document.edges.find((item) => item.id === edgeId)?.data;
            if (
                previous?.foreignKey?.automatic &&
                normalizedData.foreignKey?.automatic &&
                (previous.line.startMarker !== normalizedData.line.startMarker ||
                    previous.line.endMarker !== normalizedData.line.endMarker)
            )
                normalizedData.foreignKey.automatic = false;
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes,
                    edges: state.document.edges.map((edge) =>
                        edge.id === edgeId
                            ? {
                                  ...edge,
                                  ...(pair
                                      ? {
                                            sourceHandle: columnHandleId(
                                                pair.source,
                                                parseColumnHandle(edge.sourceHandle)?.side ??
                                                    "right",
                                            ),
                                            targetHandle: columnHandleId(
                                                pair.target,
                                                parseColumnHandle(edge.targetHandle)?.side ??
                                                    "left",
                                            ),
                                        }
                                      : {}),
                                  data: structuredClone(normalizedData),
                              }
                            : edge,
                    ),
                }),
                revision: state.revision + 1,
            }));
        },

        selectConnectionEdge: (edgeId) => {
            if (!get().document.edges.some((edge) => edge.id === edgeId)) return;
            set((state) => ({
                document: {
                    ...state.document,
                    nodes: state.document.nodes.map((node) => withSelected(node, false)),
                    edges: state.document.edges.map((edge) =>
                        withSelected(edge, edge.id === edgeId),
                    ),
                },
                selectedNodeIds: [],
                selectedEdgeIds: [edgeId],
            }));
        },

        reconnectConnectionEdge: (edgeId, connection) => {
            const { source, target } = connection;
            const { nodes, edges } = get().document;
            if (!source || !target || !canConnect(nodes, connection)) return;
            if (
                !nodes.some((node) => node.id === source) ||
                !nodes.some((node) => node.id === target)
            ) {
                return;
            }
            const current = edges.find((edge) => edge.id === edgeId);
            if (
                !current ||
                (current.source === source &&
                    current.target === target &&
                    current.sourceHandle === connection.sourceHandle &&
                    current.targetHandle === connection.targetHandle)
            ) {
                return;
            }

            const inferred = keyForConnection(nodes, connection);
            const old = current.data.foreignKey;
            const nextKey =
                old && inferred
                    ? {
                          ...old,
                          pairs:
                              current.source === source && current.target === target
                                  ? [...inferred.pairs, ...old.pairs.slice(1)]
                                  : inferred.pairs,
                      }
                    : inferred;
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes,
                    edges: state.document.edges.map((edge) =>
                        edge.id === edgeId
                            ? {
                                  ...edge,
                                  source,
                                  target,
                                  sourceHandle: connection.sourceHandle,
                                  targetHandle: connection.targetHandle,
                                  // The old route no longer fits the new endpoints.
                                  data: {
                                      ...edge.data,
                                      foreignKey: nextKey,
                                      line: { ...edge.data.line, bendPoints: [] },
                                  },
                              }
                            : edge,
                    ),
                }),
                revision: state.revision + 1,
            }));
        },

        reverseConnectionEdge: (edgeId) => {
            if (!get().document.edges.some((edge) => edge.id === edgeId)) return;
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes,
                    edges: state.document.edges.map((edge) =>
                        edge.id === edgeId
                            ? {
                                  ...edge,
                                  source: edge.target,
                                  target: edge.source,
                                  sourceHandle: edge.targetHandle,
                                  targetHandle: edge.sourceHandle,
                                  data: {
                                      ...edge.data,
                                      foreignKey: reverseKey(edge.data.foreignKey),
                                      line: {
                                          ...edge.data.line,
                                          ...(edge.data.foreignKey
                                              ? {
                                                    startMarker: edge.data.line.endMarker,
                                                    endMarker: edge.data.line.startMarker,
                                                }
                                              : {}),
                                          bendPoints: [...edge.data.line.bendPoints].reverse(),
                                          startMultiplicity: edge.data.line.endMultiplicity,
                                          endMultiplicity: edge.data.line.startMultiplicity,
                                      },
                                  },
                              }
                            : edge,
                    ),
                }),
                revision: state.revision + 1,
            }));
        },

        deleteEdge: (edgeId) => {
            if (!get().document.edges.some((edge) => edge.id === edgeId)) return;
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes,
                    edges: state.document.edges.filter((edge) => edge.id !== edgeId),
                }),
                selectedEdgeIds: state.selectedEdgeIds.filter((id) => id !== edgeId),
                revision: state.revision + 1,
            }));
        },

        addComponentNode: (data, position) => {
            const node = { ...createComponentNode(position, data), selected: true };
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: [...state.document.nodes.map((item) => withSelected(item, false)), node],
                    edges: state.document.edges,
                }),
                selectedNodeIds: [node.id],
                selectedEdgeIds: [],
                selectedSequencePart: null,
                revision: state.revision + 1,
            }));
            return node.id;
        },

        // Part of adding a node so it makes no history step of its own
        placeNode: (nodeId, position) => {
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === nodeId ? { ...node, position } : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        addShapeNode: (kind, position) => {
            const node = createShapeNode(kind, position);
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: [
                        ...state.document.nodes.map((item) => withSelected(item, false)),
                        { ...node, selected: true },
                    ],
                    edges: state.document.edges,
                }),
                selectedNodeIds: [node.id],
                selectedEdgeIds: [],
                selectedSequencePart: null,
                revision: state.revision + 1,
            }));
            return node.id;
        },

        requestShapeEdit: (nodeId) => set({ shapeEditRequest: nodeId }),

        addSequenceNode: (position) => {
            const node = createSequenceNode(position);
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: [
                        ...state.document.nodes.map((item) => withSelected(item, false)),
                        { ...node, selected: true },
                    ],
                    edges: state.document.edges,
                }),
                selectedNodeIds: [node.id],
                selectedEdgeIds: [],
                selectedSequencePart: null,
                revision: state.revision + 1,
            }));
            return node.id;
        },

        addFrameNode: (position) => {
            const node = createGroupNode({
                position,
                ...FRAME_SIZE,
                title: DEFAULT_FRAME_TITLE,
                fixedSize: true,
                frame: true,
            });
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: [
                        ...state.document.nodes.map((item) => withSelected(item, false)),
                        { ...node, selected: true },
                    ],
                    edges: state.document.edges.map((edge) => withSelected(edge, false)),
                }),
                selectedNodeIds: [node.id],
                selectedEdgeIds: [],
                selectedSequencePart: null,
                revision: state.revision + 1,
            }));
            return node.id;
        },

        updateSequenceNode: (nodeId, change) => {
            const source = get().document.nodes.find((node) => node.id === nodeId);
            if (!source || source.type !== "sequence" || source.data.locked) return;
            const data = normalizeSequenceData(change(source.data));
            if (JSON.stringify(data) === JSON.stringify(source.data)) return;
            const { width, height } = layoutSequence(data);
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === nodeId && node.type === "sequence"
                            ? { ...node, data, width, height }
                            : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        selectSequencePart: (part) => set({ selectedSequencePart: part }),

        // Says yes whenever a part is picked so the Delete key never takes the whole block then
        openSequenceCode: (nodeId) => set({ sequenceCodeNodeId: nodeId }),

        deleteSelectedPart: () => {
            const part = get().selectedSequencePart;
            if (!part) return false;
            get().updateSequenceNode(part.nodeId, (data) =>
                part.kind === "participant"
                    ? removeParticipant(data, part.id)
                    : part.endId
                      ? removeSteps(data, part.id, part.endId)
                      : removeStep(data, part.id),
            );
            set({ selectedSequencePart: null });
            return true;
        },

        updateShapeNode: (nodeId, patch) => {
            const source = get().document.nodes.find((node) => node.id === nodeId);
            if (!source || source.type !== "shape") return;

            // Text and shapes are different things: neither can be turned into the other.
            const kind =
                patch.kind && (patch.kind === "text") === (source.data.kind === "text")
                    ? patch.kind
                    : source.data.kind;
            const data = normalizeShapeNodeData({ ...source.data, ...patch, kind });
            if (JSON.stringify(data) === JSON.stringify(source.data)) return;
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === nodeId && node.type === "shape"
                            ? { ...node, draggable: !data.locked, data }
                            : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        updateComponentNode: (nodeId, data) => {
            if (
                !get().document.nodes.some(
                    (node) => node.id === nodeId && node.type === "component",
                )
            ) {
                return;
            }
            const normalizedData = normalizeComponentNodeData(data);
            const minimumDimensions = getMinimumComponentNodeDimensions(normalizedData);
            const preferredWidth =
                normalizedData.umlClass || normalizedData.dbTable
                    ? getRecommendedComponentNodeDimensions(normalizedData).width
                    : minimumDimensions.width;
            // A removed table column takes the connections drawn to it along.
            const columnIds = new Set(normalizedData.dbTable?.columns.map((column) => column.id));
            const keepsEnd = (endNode: string, handle: string | null | undefined) => {
                const column = parseColumnHandle(handle);
                return endNode !== nodeId || !column || columnIds.has(column.columnId);
            };
            get().beginTransaction();
            set((state) => ({
                document: withGraph(
                    state.document,
                    {
                        nodes: state.document.nodes.map((node) =>
                            node.id === nodeId && node.type === "component"
                                ? {
                                      ...node,
                                      width: resizesToIcon(node, normalizedData)
                                          ? minimumDimensions.width
                                          : Math.max(node.width ?? 0, preferredWidth),
                                      height: resizesToIcon(node, normalizedData)
                                          ? minimumDimensions.height
                                          : getUpdatedComponentHeight(node, normalizedData),
                                      draggable: !normalizedData.locked,
                                      data: structuredClone(normalizedData),
                                  }
                                : node,
                        ),
                        edges: state.document.edges.filter(
                            (edge) =>
                                keepsEnd(edge.source, edge.sourceHandle) &&
                                keepsEnd(edge.target, edge.targetHandle) &&
                                !edge.data.foreignKey?.pairs.some(
                                    (pair) =>
                                        (edge.source === nodeId && !columnIds.has(pair.source)) ||
                                        (edge.target === nodeId && !columnIds.has(pair.target)),
                                ),
                        ),
                    },
                    { tableChanged: !!normalizedData.dbTable },
                ),
                revision: state.revision + 1,
            }));
        },

        updateSelectedComponentAppearance: (patch) => {
            const selectedIds = new Set(get().selectedNodeIds);
            const selectedNodes = get().document.nodes.filter(
                (node): node is ComponentNode =>
                    selectedIds.has(node.id) && node.type === "component",
            );
            if (selectedNodes.length < 2) return;

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) => {
                        if (!selectedIds.has(node.id) || node.type !== "component") return node;

                        const data = normalizeComponentNodeData({
                            ...node.data,
                            appearance: { ...node.data.appearance, ...patch },
                        });
                        const minimum = getMinimumComponentNodeDimensions(data);
                        return {
                            ...node,
                            width: Math.max(node.width ?? 0, minimum.width),
                            height: Math.max(node.height ?? 0, minimum.height),
                            data,
                        };
                    }),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        alignSelectedComponents: (alignment) => {
            const selectedIds = new Set(get().selectedNodeIds);
            const allNodes = get().document.nodes;
            const nodesById = new Map(allNodes.map((node) => [node.id, node]));
            // Components and groups align alike; a node whose ancestor group is also selected
            // simply travels with that group.
            const hasSelectedAncestor = (node: DiagramNode) => {
                let parentId = node.parentId;
                while (parentId) {
                    if (selectedIds.has(parentId)) return true;
                    parentId = nodesById.get(parentId)?.parentId;
                }
                return false;
            };
            const selectedNodes = allNodes.filter(
                (node) => selectedIds.has(node.id) && !hasSelectedAncestor(node),
            );
            if (selectedNodes.length < 2) return;

            // Nodes inside groups store positions relative to their group, so align on the
            // canvas (absolute) coordinates and convert back afterwards.
            const dimensions = selectedNodes.map((node) => {
                const fallback =
                    node.type === "component"
                        ? getRecommendedComponentNodeDimensions(node.data)
                        : { width: 0, height: 0 };
                return {
                    node,
                    absolute: getAbsoluteNodePosition(node, nodesById),
                    width: node.width ?? fallback.width,
                    height: node.height ?? fallback.height,
                };
            });
            const left = Math.min(...dimensions.map(({ absolute }) => absolute.x));
            const top = Math.min(...dimensions.map(({ absolute }) => absolute.y));
            const right = Math.max(...dimensions.map(({ absolute, width }) => absolute.x + width));
            const bottom = Math.max(
                ...dimensions.map(({ absolute, height }) => absolute.y + height),
            );
            const horizontalCenter = (left + right) / 2;
            const verticalCenter = (top + bottom) / 2;
            const dimensionsById = new Map(dimensions.map((item) => [item.node.id, item]));

            // Distribute: first and last stay put, the gaps between all items become equal.
            const distributed = new Map<string, { x: number; y: number }>();
            if (alignment === "distribute-horizontal" || alignment === "distribute-vertical") {
                if (dimensions.length < 3) return;
                const horizontal = alignment === "distribute-horizontal";
                const sorted = [...dimensions].sort((a, b) =>
                    horizontal ? a.absolute.x - b.absolute.x : a.absolute.y - b.absolute.y,
                );
                const size = (item: (typeof sorted)[number]) =>
                    horizontal ? item.width : item.height;
                const start = horizontal ? left : top;
                const span = horizontal ? right - left : bottom - top;
                const gap =
                    (span - sorted.reduce((sum, item) => sum + size(item), 0)) /
                    (sorted.length - 1);
                let cursor = start;
                for (const item of sorted) {
                    distributed.set(
                        item.node.id,
                        horizontal
                            ? { x: cursor, y: item.absolute.y }
                            : { x: item.absolute.x, y: cursor },
                    );
                    cursor += size(item) + gap;
                }
            }

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) => {
                        const item = dimensionsById.get(node.id);
                        if (!item) return node;

                        const position = { ...(distributed.get(node.id) ?? item.absolute) };
                        if (alignment === "left") position.x = left;
                        if (alignment === "horizontal-center") {
                            position.x = horizontalCenter - item.width / 2;
                        }
                        if (alignment === "right") position.x = right - item.width;
                        if (alignment === "top") position.y = top;
                        if (alignment === "vertical-center") {
                            position.y = verticalCenter - item.height / 2;
                        }
                        if (alignment === "bottom") position.y = bottom - item.height;

                        const parent = node.parentId ? nodesById.get(node.parentId) : undefined;
                        const origin = parent
                            ? getAbsoluteNodePosition(parent, nodesById)
                            : { x: 0, y: 0 };
                        return {
                            ...node,
                            position: { x: position.x - origin.x, y: position.y - origin.y },
                        };
                    }),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        autoLayout: (options) => {
            const { document, selectedNodeIds } = get();
            if (document.nodes.length < 2) return null;

            // With two or more items selected only that area is arranged; otherwise everything.
            const scope = getAutoLayoutScope(document.nodes, selectedNodeIds);
            const result = autoLayoutBest(document.nodes, document.edges, scope, options);
            const report = {
                before: countEdgeCrossings(document.nodes, document.edges),
                after: countEdgeCrossings(result.nodes, result.edges),
            };
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, result),
                revision: state.revision + 1,
                layoutRun: state.layoutRun + 1,
                layoutScope: scope ? [...scope] : null,
            }));

            return report;
        },

        setComponentNodeLayout: (nodeId, layout) => {
            const source = get().document.nodes.find((node) => node.id === nodeId);
            if (!source || source.type !== "component") return;

            const data = normalizeComponentNodeData({ ...source.data, layout });
            const dimensions = getRecommendedComponentNodeDimensions(data);
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === nodeId && node.type === "component"
                            ? { ...node, ...dimensions, data: structuredClone(data) }
                            : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        fitComponentNode: (nodeId) => {
            const source = get().document.nodes.find((node) => node.id === nodeId);
            if (!source || source.type !== "component") return;

            const dimensions = getRecommendedComponentNodeDimensions(source.data);
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === nodeId ? { ...node, ...dimensions } : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        moveComponentNodeLayer: (nodeId, move) => {
            const nodes = get().document.nodes;
            const source = nodes.find((node) => node.id === nodeId);
            if (!source) return;

            const siblings = nodes.filter((node) => node.parentId === source.parentId);
            const siblingIndex = siblings.findIndex((node) => node.id === nodeId);
            const targetSiblingIndex =
                move === "front"
                    ? siblings.length - 1
                    : move === "back"
                      ? 0
                      : move === "forward"
                        ? Math.min(siblingIndex + 1, siblings.length - 1)
                        : Math.max(siblingIndex - 1, 0);
            if (targetSiblingIndex === siblingIndex) return;

            const target = siblings[targetSiblingIndex];
            if (!target) return;
            const sourceIds = collectDescendantIds(nodes, [source.id]);
            const targetIds = collectDescendantIds(nodes, [target.id]);
            const sourceBlock = nodes.filter((node) => sourceIds.has(node.id));
            const remaining = nodes.filter((node) => !sourceIds.has(node.id));
            const targetIndexes = remaining.flatMap((node, index) =>
                targetIds.has(node.id) ? [index] : [],
            );
            const insertAfterTarget = move === "forward" || move === "front";
            const insertionIndex = insertAfterTarget
                ? Math.max(...targetIndexes) + 1
                : Math.min(...targetIndexes);
            const nextNodes = [...remaining];
            nextNodes.splice(insertionIndex, 0, ...sourceBlock);

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: nextNodes,
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        toggleComponentNodeLock: (nodeId) => {
            const source = get().document.nodes.find((node) => node.id === nodeId);
            if (!source) return;

            if (source.type === "group") {
                // Locking a group also locks everything inside it.
                const locked = !source.data.locked;
                const inside = collectDescendantIds(get().document.nodes, [nodeId]);
                get().beginTransaction();
                set((state) => ({
                    document: withGraph(state.document, {
                        nodes: state.document.nodes.map((node) => {
                            if (!inside.has(node.id)) return node;
                            const ownLock = node.type !== "group" && node.data.locked;
                            const draggable = !(locked || ownLock);
                            return node.id === nodeId && node.type === "group"
                                ? { ...node, draggable, data: { ...node.data, locked } }
                                : { ...node, draggable };
                        }),
                        edges: state.document.edges,
                    }),
                    revision: state.revision + 1,
                }));
                return;
            }
            if (source.type === "sequence") {
                const locked = !source.data.locked;
                get().beginTransaction();
                set((state) => ({
                    document: withGraph(state.document, {
                        nodes: state.document.nodes.map((node) =>
                            node.id === nodeId && node.type === "sequence"
                                ? { ...node, draggable: !locked, data: { ...node.data, locked } }
                                : node,
                        ),
                        edges: state.document.edges,
                    }),
                    selectedSequencePart: null,
                    revision: state.revision + 1,
                }));
                return;
            }
            if (source.type === "shape") {
                const locked = !source.data.locked;
                get().beginTransaction();
                set((state) => ({
                    document: withGraph(state.document, {
                        nodes: state.document.nodes.map((node) =>
                            node.id === nodeId && node.type === "shape"
                                ? { ...node, draggable: !locked, data: { ...node.data, locked } }
                                : node,
                        ),
                        edges: state.document.edges,
                    }),
                    revision: state.revision + 1,
                }));
                return;
            }
            if (source.type !== "component") return;

            const locked = !source.data.locked;
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === nodeId && node.type === "component"
                            ? {
                                  ...node,
                                  draggable: !locked,
                                  data: normalizeComponentNodeData({ ...node.data, locked }),
                              }
                            : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        duplicateComponentNode: (nodeId) => {
            const source = get().document.nodes.find((node) => node.id === nodeId);
            if (!source || source.type !== "component") return null;
            const duplicateBase = createComponentNode(
                { x: source.position.x + 32, y: source.position.y + 32 },
                source.data,
            );
            const duplicate = {
                ...duplicateBase,
                parentId: source.parentId,
                width: source.width ?? duplicateBase.width,
                height: source.height ?? duplicateBase.height,
                selected: true,
            };
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: [
                        ...state.document.nodes.map((node) => withSelected(node, false)),
                        duplicate,
                    ],
                    edges: state.document.edges,
                }),
                selectedNodeIds: [duplicate.id],
                selectedEdgeIds: [],
                revision: state.revision + 1,
            }));
            return duplicate.id;
        },

        addConnectedNode: (sourceId, side) => {
            const document = get().document;
            const source = document.nodes.find((node) => node.id === sourceId);
            if (!source) return null;
            const slot = findQuickAddSlot(document.nodes, sourceId, side, document.edges);
            if (!slot) return null;
            // The new node keeps the look of the one it grows from so a row reads as a set
            let node: DiagramNode;
            if (source.type === "component") {
                if (source.data.umlClass || source.data.dbTable) return null;
                const base = createComponentNode(
                    slot.position,
                    createComponentNodeData({
                        layout: source.data.layout,
                        shape: source.data.shape,
                        appearance: source.data.appearance,
                    }),
                );
                node = {
                    ...base,
                    parentId: source.parentId,
                    width: slot.width,
                    height: slot.height,
                    selected: true,
                };
            } else if (source.type === "shape") {
                if (source.data.kind === "text") return null;
                node = {
                    ...createShapeNode(source.data.kind, slot.position, {
                        width: slot.width,
                        height: slot.height,
                        parentId: source.parentId,
                        data: { ...source.data, text: "", locked: false },
                    }),
                    selected: true,
                };
            } else {
                return null;
            }
            const edge = createConnectionEdge({
                source: sourceId,
                target: node.id,
                sourceHandle: side,
                targetHandle: oppositeSide[side],
            });
            // The new line looks like the ones already leaving that node, preferring this side, so
            // a fork stays one family. A first line uses square corners, which keep a row of new
            // nodes in one even fork instead of a tangle of curves.
            const outgoing = document.edges.filter(
                (item) => item.source === sourceId && item.source !== item.target,
            );
            const sameSide = outgoing.filter((item) => item.sourceHandle === side);
            const model = (sameSide.length ? sameSide : outgoing).at(-1);
            if (model) {
                edge.data.preset = model.data.preset;
                edge.data.line = { ...model.data.line };
            } else {
                edge.data.line.shape = "smooth-step";
            }
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: [
                        ...state.document.nodes.map((item) => ({
                            ...item,
                            selected: false,
                            position:
                                slot.moves.find((move) => move.id === item.id)?.position ??
                                item.position,
                        })),
                        node,
                    ],
                    edges: [...state.document.edges, edge],
                }),
                selectedNodeIds: [node.id],
                selectedEdgeIds: [],
                selectedSequencePart: null,
                revision: state.revision + 1,
            }));
            return node.id;
        },

        getSelectionSnapshot: () => {
            const { document, selectedNodeIds } = get();
            if (selectedNodeIds.length === 0) return null;

            const selectedIds = collectDescendantIds(document.nodes, selectedNodeIds);
            const nodesById = new Map(document.nodes.map((node) => [node.id, node]));
            const origins: Record<string, string> = {};
            for (const node of document.nodes) {
                if (selectedIds.has(node.id) && node.parentId && !selectedIds.has(node.parentId)) {
                    origins[node.id] = node.parentId;
                }
            }
            return {
                ...snapshotGraph({
                    nodes: document.nodes
                        .filter((node) => selectedIds.has(node.id))
                        .map((node) =>
                            node.parentId && !selectedIds.has(node.parentId)
                                ? {
                                      ...node,
                                      position: getAbsoluteNodePosition(node, nodesById),
                                      parentId: undefined,
                                  }
                                : node,
                        ),
                    edges: document.edges.filter(
                        (edge) => selectedIds.has(edge.source) && selectedIds.has(edge.target),
                    ),
                }),
                origins,
            };
        },

        pasteSelection: (snapshot, offset = { x: 32, y: 32 }) => {
            if (snapshot.nodes.length === 0) return [];

            const nodeIdMap = new Map(snapshot.nodes.map((node) => [node.id, nanoid()]));
            const currentNodes = get().document.nodes;
            const currentById = new Map(currentNodes.map((node) => [node.id, node]));
            const pastedNodes = snapshot.nodes
                .map((source) => {
                    const clone = cloneNodeForPaste(source, nodeIdMap, offset);
                    const originId = snapshot.origins?.[source.id];
                    const origin = originId ? currentById.get(originId) : undefined;
                    if (!clone || clone.parentId || origin?.type !== "group") return clone;

                    // Re-parent into the original group; positions there are group-relative.
                    const originPosition = getAbsoluteNodePosition(origin, currentById);
                    return {
                        ...clone,
                        parentId: origin.id,
                        selected: true,
                        position: {
                            x: clone.position.x - originPosition.x,
                            y: clone.position.y - originPosition.y,
                        },
                    };
                })
                .filter((node): node is DiagramNode => node !== null);
            const pastedEdges = snapshot.edges.flatMap((source) => {
                const nextSource = nodeIdMap.get(source.source);
                const nextTarget = nodeIdMap.get(source.target);
                if (!nextSource || !nextTarget) return [];
                return [
                    {
                        ...structuredClone(source),
                        id: nanoid(),
                        source: nextSource,
                        target: nextTarget,
                        selected: false,
                    },
                ];
            });
            const rootIds = new Set(
                snapshot.nodes.filter((node) => !node.parentId).map(({ id }) => nodeIdMap.get(id)),
            );
            const pastedIds = pastedNodes
                .filter((node) => rootIds.has(node.id))
                .map(({ id }) => id);

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: [
                        ...state.document.nodes.map((node) => withSelected(node, false)),
                        ...pastedNodes,
                    ],
                    edges: [
                        ...state.document.edges.map((edge) => withSelected(edge, false)),
                        ...pastedEdges,
                    ],
                }),
                selectedNodeIds: pastedIds,
                selectedEdgeIds: [],
                selectedSequencePart: null,
                revision: state.revision + 1,
            }));
            return pastedIds;
        },

        duplicateSelection: () => {
            const snapshot = get().getSelectionSnapshot();
            return snapshot ? get().pasteSelection(snapshot) : [];
        },

        canGroupSelection: () => {
            const { document, selectedNodeIds } = get();
            return getGroupableSelection(document.nodes, selectedNodeIds) !== null;
        },

        groupSelection: () => {
            const { document, selectedNodeIds } = get();
            const result = groupNodes(document.nodes, selectedNodeIds);
            if (!result) return null;

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: result.nodes.map((node) =>
                        withSelected(node, node.id === result.groupId),
                    ),
                    edges: state.document.edges.map((edge) => withSelected(edge, false)),
                }),
                selectedNodeIds: [result.groupId],
                selectedEdgeIds: [],
                revision: state.revision + 1,
            }));
            return result.groupId;
        },

        ungroupSelection: () => {
            const { document, selectedNodeIds } = get();
            const groupIds = document.nodes
                .filter((node) => node.type === "group" && selectedNodeIds.includes(node.id))
                .map(({ id }) => id);
            const result = ungroupNodes(document.nodes, groupIds);
            if (!result) return [];

            const released = new Set(result.releasedIds);
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: result.nodes.map((node) => withSelected(node, released.has(node.id))),
                    edges: state.document.edges.map((edge) => withSelected(edge, false)),
                }),
                selectedNodeIds: result.releasedIds,
                selectedEdgeIds: [],
                revision: state.revision + 1,
            }));
            return result.releasedIds;
        },

        renameGroup: (groupId, title) => {
            const next = title.trim().slice(0, 80);
            const group = get().document.nodes.find((node) => node.id === groupId);
            if (!next || !group || group.type !== "group" || group.data.title === next) return;

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === groupId && node.type === "group"
                            ? { ...node, data: { ...node.data, title: next } }
                            : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        setGroupDescription: (groupId, description) => {
            const next = description.trim().slice(0, COMPONENT_DESCRIPTION_MAX_LENGTH);
            const group = get().document.nodes.find((node) => node.id === groupId);
            if (!group || group.type !== "group" || group.data.description === next) return;

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === groupId && node.type === "group"
                            ? { ...node, data: { ...node.data, description: next } }
                            : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        beginGroupResize: (groupId) => {
            get().beginTransaction();
            set((state) => ({
                document: withGraph(
                    state.document,
                    {
                        nodes: state.document.nodes.map((node) =>
                            node.id === groupId && node.type === "group"
                                ? { ...node, data: { ...node.data, fixedSize: true } }
                                : node,
                        ),
                        edges: state.document.edges,
                    },
                    { fit: false },
                ),
            }));
        },

        fitGroup: (groupId) => {
            const group = get().document.nodes.find((node) => node.id === groupId);
            if (!group || group.type !== "group") return;

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === groupId && node.type === "group"
                            ? { ...node, data: { ...node.data, fixedSize: false } }
                            : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        setGroupTransparent: (groupId, transparent) => {
            const group = get().document.nodes.find((node) => node.id === groupId);
            if (!group || group.type !== "group" || group.data.transparent === transparent) return;

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === groupId && node.type === "group"
                            ? { ...node, data: { ...node.data, transparent } }
                            : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        setGroupIcon: (groupId, icon) => {
            const group = get().document.nodes.find((node) => node.id === groupId);
            if (!group || group.type !== "group" || group.data.icon === icon) return;

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === groupId && node.type === "group"
                            ? { ...node, data: { ...node.data, icon } }
                            : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        setGroupColor: (groupId, color) => {
            const group = get().document.nodes.find((node) => node.id === groupId);
            if (!group || group.type !== "group" || group.data.color === color) return;

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === groupId && node.type === "group"
                            ? { ...node, data: { ...node.data, color } }
                            : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        finishMarqueeSelection: (marquee) => {
            const { document, selectedNodeIds } = get();
            const dropped = new Set(
                getGroupsNotEnclosedBy(document.nodes, selectedNodeIds, marquee),
            );
            if (dropped.size === 0) return;

            set((state) => ({
                document: {
                    ...state.document,
                    nodes: state.document.nodes.map((node) =>
                        dropped.has(node.id) ? { ...node, selected: false } : node,
                    ),
                },
                selectedNodeIds: state.selectedNodeIds.filter((id) => !dropped.has(id)),
            }));
        },

        deleteNode: (nodeId) => {
            const document = get().document;
            if (!document.nodes.some((node) => node.id === nodeId)) return;
            const nodeIds = collectDescendantIds(document.nodes, [nodeId]);
            get().beginTransaction();
            set((state) => ({
                document: withGraph(document, {
                    nodes: document.nodes.filter((node) => !nodeIds.has(node.id)),
                    edges: document.edges.filter(
                        (edge) => !nodeIds.has(edge.source) && !nodeIds.has(edge.target),
                    ),
                }),
                selectedNodeIds: [],
                selectedEdgeIds: [],
                selectedSequencePart: null,
                revision: state.revision + 1,
            }));
        },

        selectComponentNode: (nodeId) => {
            const state = get();
            if (!state.document.nodes.some((node) => node.id === nodeId)) return;
            if (state.selectedSequencePart?.nodeId !== nodeId) {
                set({ selectedSequencePart: null });
            }
            if (state.selectedNodeIds.includes(nodeId)) return;

            set({
                document: {
                    ...state.document,
                    nodes: state.document.nodes.map((node) =>
                        withSelected(node, node.id === nodeId),
                    ),
                    edges: state.document.edges.map((edge) => withSelected(edge, false)),
                },
                selectedNodeIds: [nodeId],
                selectedEdgeIds: [],
            });
        },

        setSelection: (selectedNodeIds, selectedEdgeIds) => {
            const part = get().selectedSequencePart;
            const keep =
                selectedNodeIds.length === 1 && selectedNodeIds[0] === part?.nodeId ? part : null;
            set({ selectedNodeIds, selectedEdgeIds, selectedSequencePart: keep });
        },

        selectAll: () => {
            const { document } = get();
            const selectedNodeIds = document.nodes.map(({ id }) => id);
            const selectedEdgeIds = document.edges.map(({ id }) => id);
            if (selectedNodeIds.length === 0 && selectedEdgeIds.length === 0) return;

            set((state) => ({
                document: {
                    ...state.document,
                    nodes: state.document.nodes.map((node) => withSelected(node, true)),
                    edges: state.document.edges.map((edge) => withSelected(edge, true)),
                },
                selectedNodeIds,
                selectedEdgeIds,
                selectedSequencePart: null,
            }));
        },

        clearSelection: () => {
            set((state) => ({
                document: {
                    ...state.document,
                    nodes: state.document.nodes.map((node) => withSelected(node, false)),
                    edges: state.document.edges.map((edge) => withSelected(edge, false)),
                },
                selectedNodeIds: [],
                selectedEdgeIds: [],
                selectedSequencePart: null,
            }));
        },

        deleteSelection: () => {
            const { selectedNodeIds, selectedEdgeIds, document } = get();
            if (selectedNodeIds.length === 0 && selectedEdgeIds.length === 0) return;

            get().beginTransaction();
            const nodeIds = collectDescendantIds(document.nodes, selectedNodeIds);
            const edgeIds = new Set(selectedEdgeIds);

            set((state) => ({
                document: withGraph(document, {
                    nodes: document.nodes.filter((node) => !nodeIds.has(node.id)),
                    edges: document.edges.filter(
                        (edge) =>
                            !edgeIds.has(edge.id) &&
                            !nodeIds.has(edge.source) &&
                            !nodeIds.has(edge.target),
                    ),
                }),
                selectedNodeIds: [],
                selectedEdgeIds: [],
                selectedSequencePart: null,
                revision: state.revision + 1,
            }));
        },

        beginTransaction: () => {
            set((state) => ({
                past: [...state.past.slice(-49), snapshotGraph(state.document)],
                future: [],
            }));
        },

        setTitle: (title) => {
            set((state) => ({
                document: { ...state.document, title, updatedAt: new Date().toISOString() },
                revision: state.revision + 1,
            }));
        },

        setViewport: (viewport) => {
            set((state) => ({
                document: { ...state.document, viewport, updatedAt: new Date().toISOString() },
                revision: state.revision + 1,
            }));
        },

        undo: () => {
            const state = get();
            const previous = state.past.at(-1);
            if (!previous) return;

            set({
                document: withGraph(state.document, previous),
                revision: state.revision + 1,
                past: state.past.slice(0, -1),
                future: [snapshotGraph(state.document), ...state.future.slice(0, 49)],
                selectedNodeIds: [],
                selectedEdgeIds: [],
                selectedSequencePart: null,
            });
        },

        redo: () => {
            const state = get();
            const next = state.future[0];
            if (!next) return;

            set({
                document: withGraph(state.document, next),
                revision: state.revision + 1,
                past: [...state.past.slice(-49), snapshotGraph(state.document)],
                future: state.future.slice(1),
                selectedNodeIds: [],
                selectedEdgeIds: [],
                selectedSequencePart: null,
            });
        },
    }));
}
