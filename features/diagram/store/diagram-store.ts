import type { Connection, EdgeChangeset, NodeChangeset, Viewport } from "@xyflow/react";
import { nanoid } from "nanoid";
import { createStore } from "zustand/vanilla";
import type { DiagramDocument, DiagramEdge, DiagramNode } from "@/features/diagram/model/types";
import {
    createComponentNode,
    normalizeComponentNodeData,
} from "@/features/diagram/nodes/component/component-node.factory";
import { getRecommendedComponentNodeDimensions } from "@/features/diagram/nodes/component/component-node-sizing";
import type {
    ComponentNodeData,
    ComponentNodeLayout,
} from "@/features/diagram/nodes/component/component-node.types";

type GraphSnapshot = Pick<DiagramDocument, "nodes" | "edges">;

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
    addComponentNode: (data: ComponentNodeData, position: { x: number; y: number }) => string;
    updateComponentNode: (nodeId: string, data: ComponentNodeData) => void;
    setComponentNodeLayout: (nodeId: string, layout: ComponentNodeLayout) => void;
    fitComponentNode: (nodeId: string) => void;
    duplicateComponentNode: (nodeId: string) => string | null;
    deleteNode: (nodeId: string) => void;
    setSelection: (nodeIds: string[], edgeIds: string[]) => void;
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
                    edges: [
                        ...state.document.edges,
                        {
                            id: nanoid(),
                            source: connection.source,
                            target: connection.target,
                            sourceHandle: connection.sourceHandle,
                            targetHandle: connection.targetHandle,
                        },
                    ],
                }),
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
            get().beginTransaction();
            set((state) => ({
                document: withGraph(state.document, {
                    nodes: state.document.nodes.map((node) =>
                        node.id === nodeId
                            ? { ...node, data: structuredClone(normalizedData) }
                            : node,
                    ),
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

        setSelection: (selectedNodeIds, selectedEdgeIds) => {
            set({ selectedNodeIds, selectedEdgeIds });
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
