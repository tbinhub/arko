import type { Connection, EdgeChangeset, NodeChangeset, Viewport } from "@xyflow/react";
import { nanoid } from "nanoid";
import { createStore } from "zustand/vanilla";
import {
    createConnectionEdge,
    normalizeConnectionEdgeData,
} from "@/features/diagram/edges/connection/connection-edge.factory";
import type { ConnectionEdgeData } from "@/features/diagram/edges/connection/connection-edge.types";
import type { DiagramDocument, DiagramEdge, DiagramNode } from "@/features/diagram/model/types";
import {
    createComponentNode,
    normalizeComponentNodeData,
} from "@/features/diagram/nodes/component/component-node.factory";
import {
    getMinimumComponentNodeDimensions,
    getRecommendedComponentNodeDimensions,
} from "@/features/diagram/nodes/component/component-node-sizing";
import type {
    ComponentNodeAppearance,
    ComponentNodeData,
    ComponentNodeLayout,
} from "@/features/diagram/nodes/component/component-node.types";

type GraphSnapshot = Pick<DiagramDocument, "nodes" | "edges">;
export type DiagramSelectionSnapshot = GraphSnapshot;
export type ComponentNodeAlignment =
    "left" | "horizontal-center" | "right" | "top" | "vertical-center" | "bottom";
export type ComponentNodeLayerMove = "forward" | "backward" | "front" | "back";

type DiagramEditorState = {
    document: DiagramDocument;
    revision: number;
    selectedNodeIds: string[];
    selectedEdgeIds: string[];
    past: GraphSnapshot[];
    future: GraphSnapshot[];
    onNodesChange: (changes: NodeChangeset<DiagramNode>) => void;
    onEdgesChange: (changes: EdgeChangeset<DiagramEdge>) => void;
    connect: (connection: Connection) => void;
    updateConnectionEdge: (edgeId: string, data: ConnectionEdgeData) => void;
    selectConnectionEdge: (edgeId: string) => void;
    reverseConnectionEdge: (edgeId: string) => void;
    deleteEdge: (edgeId: string) => void;
    addComponentNode: (data: ComponentNodeData, position: { x: number; y: number }) => string;
    updateComponentNode: (nodeId: string, data: ComponentNodeData) => void;
    updateSelectedComponentAppearance: (patch: Partial<ComponentNodeAppearance>) => void;
    alignSelectedComponents: (alignment: ComponentNodeAlignment) => void;
    setComponentNodeLayout: (nodeId: string, layout: ComponentNodeLayout) => void;
    fitComponentNode: (nodeId: string) => void;
    moveComponentNodeLayer: (nodeId: string, move: ComponentNodeLayerMove) => void;
    toggleComponentNodeLock: (nodeId: string) => void;
    duplicateComponentNode: (nodeId: string) => string | null;
    getSelectionSnapshot: () => DiagramSelectionSnapshot | null;
    pasteSelection: (
        snapshot: DiagramSelectionSnapshot,
        offset?: { x: number; y: number },
    ) => string[];
    duplicateSelection: () => string[];
    deleteNode: (nodeId: string) => void;
    selectComponentNode: (nodeId: string) => void;
    setSelection: (nodeIds: string[], edgeIds: string[]) => void;
    selectAll: () => void;
    deleteSelection: () => void;
    beginTransaction: () => void;
    setTitle: (title: string) => void;
    setViewport: (viewport: Viewport) => void;
    undo: () => void;
    redo: () => void;
};

export type DiagramStore = ReturnType<typeof createDiagramStore>;

function cloneGraph(document: Pick<DiagramDocument, "nodes" | "edges">): GraphSnapshot {
    return {
        nodes: structuredClone(document.nodes),
        edges: structuredClone(document.edges),
    };
}

function withGraph(
    document: DiagramDocument,
    graph: GraphSnapshot,
    updatedAt = new Date().toISOString(),
): DiagramDocument {
    return { ...document, ...graph, updatedAt };
}

export function createDiagramStore(initialDocument: DiagramDocument) {
    return createStore<DiagramEditorState>()((set, get) => ({
        document: structuredClone(initialDocument),
        revision: 0,
        selectedNodeIds: [],
        selectedEdgeIds: [],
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
                const graph = {
                    nodes: changes.applyTo(state.document.nodes),
                    edges: state.document.edges,
                };
                return {
                    document: persistent
                        ? withGraph(state.document, graph)
                        : { ...state.document, ...graph },
                    revision: persistent ? state.revision + 1 : state.revision,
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
                connection.source === connection.target
            ) {
                return;
            }

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes,
                    edges: [...state.document.edges, createConnectionEdge(connection)],
                }),
                revision: state.revision + 1,
            }));
        },

        updateConnectionEdge: (edgeId, data) => {
            if (!get().document.edges.some((edge) => edge.id === edgeId)) return;
            const normalizedData = normalizeConnectionEdgeData(data);
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes,
                    edges: state.document.edges.map((edge) =>
                        edge.id === edgeId
                            ? { ...edge, data: structuredClone(normalizedData) }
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
                    nodes: state.document.nodes.map((node) => ({ ...node, selected: false })),
                    edges: state.document.edges.map((edge) => ({
                        ...edge,
                        selected: edge.id === edgeId,
                    })),
                },
                selectedNodeIds: [],
                selectedEdgeIds: [edgeId],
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
                                      line: {
                                          ...edge.data.line,
                                          bendPoints: [...edge.data.line.bendPoints].reverse(),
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
                    nodes: [
                        ...state.document.nodes.map((item) => ({ ...item, selected: false })),
                        node,
                    ],
                    edges: state.document.edges,
                }),
                selectedNodeIds: [node.id],
                selectedEdgeIds: [],
                revision: state.revision + 1,
            }));
            return node.id;
        },

        updateComponentNode: (nodeId, data) => {
            if (!get().document.nodes.some((node) => node.id === nodeId)) return;
            const normalizedData = normalizeComponentNodeData(data);
            const minimumDimensions = getMinimumComponentNodeDimensions(normalizedData);
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === nodeId
                            ? {
                                  ...node,
                                  width: Math.max(node.width ?? 0, minimumDimensions.width),
                                  height: Math.max(node.height ?? 0, minimumDimensions.height),
                                  draggable: !normalizedData.locked,
                                  data: structuredClone(normalizedData),
                              }
                            : node,
                    ),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        updateSelectedComponentAppearance: (patch) => {
            const selectedIds = new Set(get().selectedNodeIds);
            const selectedNodes = get().document.nodes.filter(
                (node) => selectedIds.has(node.id) && node.type === "component",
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
            const selectedNodes = get().document.nodes.filter(
                (node) => selectedIds.has(node.id) && node.type === "component",
            );
            if (selectedNodes.length < 2) return;

            const dimensions = selectedNodes.map((node) => {
                const fallback = getRecommendedComponentNodeDimensions(node.data);
                return {
                    node,
                    width: node.width ?? fallback.width,
                    height: node.height ?? fallback.height,
                };
            });
            const left = Math.min(...dimensions.map(({ node }) => node.position.x));
            const top = Math.min(...dimensions.map(({ node }) => node.position.y));
            const right = Math.max(...dimensions.map(({ node, width }) => node.position.x + width));
            const bottom = Math.max(
                ...dimensions.map(({ node, height }) => node.position.y + height),
            );
            const horizontalCenter = (left + right) / 2;
            const verticalCenter = (top + bottom) / 2;
            const dimensionsById = new Map(dimensions.map((item) => [item.node.id, item]));

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) => {
                        const item = dimensionsById.get(node.id);
                        if (!item) return node;

                        const position = { ...node.position };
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
                        return { ...node, position };
                    }),
                    edges: state.document.edges,
                }),
                revision: state.revision + 1,
            }));
        },

        setComponentNodeLayout: (nodeId, layout) => {
            const source = get().document.nodes.find((node) => node.id === nodeId);
            if (!source) return;

            const data = normalizeComponentNodeData({ ...source.data, layout });
            const dimensions = getRecommendedComponentNodeDimensions(data);
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === nodeId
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
            if (!source) return;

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
            const currentIndex = nodes.findIndex((node) => node.id === nodeId);
            if (currentIndex < 0) return;

            const targetIndex =
                move === "front"
                    ? nodes.length - 1
                    : move === "back"
                      ? 0
                      : move === "forward"
                        ? Math.min(currentIndex + 1, nodes.length - 1)
                        : Math.max(currentIndex - 1, 0);
            if (targetIndex === currentIndex) return;

            get().beginTransaction();
            set((state) => {
                const nextNodes = [...state.document.nodes];
                const [node] = nextNodes.splice(currentIndex, 1);
                if (!node) return state;
                nextNodes.splice(targetIndex, 0, node);

                return {
                    document: withGraph(state.document, {
                        nodes: nextNodes,
                        edges: state.document.edges,
                    }),
                    revision: state.revision + 1,
                };
            });
        },

        toggleComponentNodeLock: (nodeId) => {
            const source = get().document.nodes.find((node) => node.id === nodeId);
            if (!source) return;

            const locked = !source.data.locked;
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === nodeId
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
            if (!source) return null;
            const duplicateBase = createComponentNode(
                { x: source.position.x + 32, y: source.position.y + 32 },
                source.data,
            );
            const duplicate = {
                ...duplicateBase,
                width: source.width ?? duplicateBase.width,
                height: source.height ?? duplicateBase.height,
                selected: true,
            };
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: [
                        ...state.document.nodes.map((node) => ({ ...node, selected: false })),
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

        getSelectionSnapshot: () => {
            const { document, selectedNodeIds } = get();
            if (selectedNodeIds.length === 0) return null;

            const selectedIds = new Set(selectedNodeIds);
            return cloneGraph({
                nodes: document.nodes.filter((node) => selectedIds.has(node.id)),
                edges: document.edges.filter(
                    (edge) => selectedIds.has(edge.source) && selectedIds.has(edge.target),
                ),
            });
        },

        pasteSelection: (snapshot, offset = { x: 32, y: 32 }) => {
            if (snapshot.nodes.length === 0) return [];

            const nodeIdMap = new Map(snapshot.nodes.map((node) => [node.id, nanoid()]));
            const pastedNodes = snapshot.nodes.map((source) => {
                const base = createComponentNode(
                    {
                        x: source.position.x + offset.x,
                        y: source.position.y + offset.y,
                    },
                    normalizeComponentNodeData(source.data),
                );
                return {
                    ...base,
                    id: nodeIdMap.get(source.id)!,
                    width: source.width ?? base.width,
                    height: source.height ?? base.height,
                    selected: true,
                };
            });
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
            const pastedIds = pastedNodes.map(({ id }) => id);

            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: [
                        ...state.document.nodes.map((node) => ({ ...node, selected: false })),
                        ...pastedNodes,
                    ],
                    edges: [
                        ...state.document.edges.map((edge) => ({ ...edge, selected: false })),
                        ...pastedEdges,
                    ],
                }),
                selectedNodeIds: pastedIds,
                selectedEdgeIds: [],
                revision: state.revision + 1,
            }));
            return pastedIds;
        },

        duplicateSelection: () => {
            const snapshot = get().getSelectionSnapshot();
            return snapshot ? get().pasteSelection(snapshot) : [];
        },

        deleteNode: (nodeId) => {
            const document = get().document;
            if (!document.nodes.some((node) => node.id === nodeId)) return;
            get().beginTransaction();
            set((state) => ({
                document: withGraph(document, {
                    nodes: document.nodes.filter((node) => node.id !== nodeId),
                    edges: document.edges.filter(
                        (edge) => edge.source !== nodeId && edge.target !== nodeId,
                    ),
                }),
                selectedNodeIds: [],
                selectedEdgeIds: [],
                revision: state.revision + 1,
            }));
        },

        selectComponentNode: (nodeId) => {
            const state = get();
            if (!state.document.nodes.some((node) => node.id === nodeId)) return;
            if (state.selectedNodeIds.includes(nodeId)) return;

            set({
                document: {
                    ...state.document,
                    nodes: state.document.nodes.map((node) => ({
                        ...node,
                        selected: node.id === nodeId,
                    })),
                    edges: state.document.edges.map((edge) => ({ ...edge, selected: false })),
                },
                selectedNodeIds: [nodeId],
                selectedEdgeIds: [],
            });
        },

        setSelection: (selectedNodeIds, selectedEdgeIds) => {
            set({ selectedNodeIds, selectedEdgeIds });
        },

        selectAll: () => {
            const { document } = get();
            const selectedNodeIds = document.nodes.map(({ id }) => id);
            const selectedEdgeIds = document.edges.map(({ id }) => id);
            if (selectedNodeIds.length === 0 && selectedEdgeIds.length === 0) return;

            set((state) => ({
                document: {
                    ...state.document,
                    nodes: state.document.nodes.map((node) => ({ ...node, selected: true })),
                    edges: state.document.edges.map((edge) => ({ ...edge, selected: true })),
                },
                selectedNodeIds,
                selectedEdgeIds,
            }));
        },

        deleteSelection: () => {
            const { selectedNodeIds, selectedEdgeIds, document } = get();
            if (selectedNodeIds.length === 0 && selectedEdgeIds.length === 0) return;

            get().beginTransaction();
            const nodeIds = new Set(selectedNodeIds);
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
                revision: state.revision + 1,
            }));
        },

        beginTransaction: () => {
            set((state) => ({
                past: [...state.past.slice(-49), cloneGraph(state.document)],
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
                future: [cloneGraph(state.document), ...state.future.slice(0, 49)],
                selectedNodeIds: [],
                selectedEdgeIds: [],
            });
        },

        redo: () => {
            const state = get();
            const next = state.future[0];
            if (!next) return;

            set({
                document: withGraph(state.document, next),
                revision: state.revision + 1,
                past: [...state.past.slice(-49), cloneGraph(state.document)],
                future: state.future.slice(1),
                selectedNodeIds: [],
                selectedEdgeIds: [],
            });
        },
    }));
}
