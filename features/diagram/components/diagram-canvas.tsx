"use client";

import {
    Background,
    BackgroundVariant,
    ConnectionMode,
    NodeChangeset,
    ReactFlow,
    SelectionMode,
    useReactFlow,
    useNodesInitialized,
    type EdgeTypes,
    type OnNodeDrag,
    type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent } from "react";
import { Boxes } from "lucide-react";
import { cn } from "cn";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { ConnectionEdgeComponent } from "@/features/diagram/edges/connection/connection-edge";
import { ComponentNodeComponent } from "@/features/diagram/nodes/component/component-node";
import { GroupNodeComponent } from "@/features/diagram/nodes/group/group-node";
import { ShapeNodeComponent } from "@/features/diagram/nodes/shape/shape-node";
import { SequenceNodeComponent } from "@/features/diagram/nodes/sequence/sequence-node";
import {
    ARKO_SEQUENCE_DRAG_TYPE,
    STARTER_SEQUENCE_SIZE,
} from "@/features/diagram/nodes/sequence/sequence-node.constants";
import {
    ARKO_FRAME_DRAG_TYPE,
    FRAME_SIZE,
} from "@/features/diagram/nodes/group/group-node.constants";
import { getRecommendedComponentNodeDimensions } from "@/features/diagram/nodes/component/component-node-sizing";
import {
    ARKO_SHAPE_DRAG_TYPE,
    shapeKindDefinitions,
    shapeKinds,
} from "@/features/diagram/nodes/shape/shape-node.constants";
import {
    ARKO_NODE_DATA_DRAG_TYPE,
    ARKO_NODE_DRAG_TYPE,
    findNodeLibraryItem,
} from "@/features/diagram/library/node-library";
import { normalizeComponentNodeData } from "@/features/diagram/nodes/component/component-node.factory";
import { traceDependencies } from "@/features/diagram/model/dependency-trace";
import { getNodeAlignment, type NodeAlignment } from "@/features/diagram/model/alignment-guides";
import type { DiagramNode } from "@/features/diagram/model/types";
import {
    useDiagramStore,
    useDiagramStoreApi,
} from "@/features/diagram/store/diagram-store-provider";
import {
    collectDescendantIds,
    getAbsolutePosition,
} from "@/features/diagram/nodes/group/group-selection";
import { AlignmentGuides } from "./alignment-guides";
import { CanvasToolbar, type CanvasSettings, type CanvasTool } from "./canvas-toolbar";
import { SelectionContextMenu } from "./selection-context-menu";

const proOptions = { hideAttribution: true } as const;
const nodeTypes: NodeTypes = {
    component: ComponentNodeComponent,
    group: GroupNodeComponent,
    shape: ShapeNodeComponent,
    sequence: SequenceNodeComponent,
};
const edgeTypes: EdgeTypes = { connection: ConnectionEdgeComponent };

const styledCopies = {
    "arko-focused": new WeakMap<object, object>(),
    "arko-dimmed": new WeakMap<object, object>(),
};

// The same item gives the same styled copy so nodes that did not change are not drawn again
function withClassName<Item extends object>(item: Item, className: keyof typeof styledCopies) {
    const known = styledCopies[className].get(item);
    if (known) return known as Item;
    const copy: Item = { ...item, className };
    styledCopies[className].set(item, copy);
    return copy;
}

export function DiagramCanvas() {
    const canvasRef = useRef<HTMLDivElement>(null);
    const [alignment, setAlignment] = useState<NodeAlignment | null>(null);
    const [isMiddlePanning, setIsMiddlePanning] = useState(false);
    const [activeTool, setActiveTool] = useState<CanvasTool>("select");
    const [canvasSettings, setCanvasSettings] = useState<CanvasSettings>({
        snapToGrid: true,
        gridVisible: true,
        dependencyFocus: true,
    });
    const nodes = useDiagramStore((state) => state.document.nodes);
    const edges = useDiagramStore((state) => state.document.edges);
    const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
    const selectedNodeId = useDiagramStore((state) =>
        state.selectedNodeIds.length === 1 && state.selectedEdgeIds.length === 0
            ? state.selectedNodeIds[0]
            : null,
    );
    // Pointing at a node wins over the chosen one, so the flow follows the cursor
    const focusedNodeId = hoveredNodeId ?? selectedNodeId;
    const canFitSelection = useDiagramStore((state) => state.selectedNodeIds.length > 0);
    const onNodesChange = useDiagramStore((state) => state.onNodesChange);
    const onEdgesChange = useDiagramStore((state) => state.onEdgesChange);
    const connect = useDiagramStore((state) => state.connect);
    const reconnect = useDiagramStore((state) => state.reconnectConnectionEdge);
    const setSelection = useDiagramStore((state) => state.setSelection);
    const finishMarqueeSelection = useDiagramStore((state) => state.finishMarqueeSelection);
    const beginTransaction = useDiagramStore((state) => state.beginTransaction);
    const setViewport = useDiagramStore((state) => state.setViewport);
    const addComponentNode = useDiagramStore((state) => state.addComponentNode);
    const addShapeNode = useDiagramStore((state) => state.addShapeNode);
    const addSequenceNode = useDiagramStore((state) => state.addSequenceNode);
    const addFrameNode = useDiagramStore((state) => state.addFrameNode);
    // With one node chosen, whatever it calls or is called by stays clear and the rest steps back
    const { shownNodes, shownEdges } = useMemo(() => {
        const focused = canvasSettings.dependencyFocus
            ? nodes.find((node) => node.id === focusedNodeId && node.type !== "group")
            : undefined;
        if (!focused) return { shownNodes: nodes, shownEdges: edges };
        const trace = traceDependencies(edges, focused.id);
        if (!trace.edgeIds.size) return { shownNodes: nodes, shownEdges: edges };
        // The chosen node stays clear even while the pointer is on another one
        const involved = new Set([focused.id, ...trace.downstream, ...trace.upstream]);
        if (selectedNodeId) involved.add(selectedNodeId);
        return {
            shownNodes: nodes.map((node) =>
                node.id === focused.id
                    ? withClassName(node, "arko-focused")
                    : node.type === "group" || involved.has(node.id)
                      ? node
                      : withClassName(node, "arko-dimmed"),
            ),
            shownEdges: edges.map((edge) =>
                trace.edgeIds.has(edge.id) ? edge : withClassName(edge, "arko-dimmed"),
            ),
        };
    }, [nodes, edges, focusedNodeId, selectedNodeId, canvasSettings.dependencyFocus]);
    const marqueeStart = useRef<{ x: number; y: number } | null>(null);
    const storeApi = useDiagramStoreApi();
    // Only the first render needs it because the canvas owns the viewport afterwards
    const [initialViewport] = useState(() => storeApi.getState().document.viewport);
    const { screenToFlowPosition, fitView, zoomIn, zoomOut, getZoom } = useReactFlow();
    const layoutRun = useDiagramStore((state) => state.layoutRun);
    const lastLayoutRun = useRef(layoutRun);
    // While an auto layout settles, nodes glide to their new place instead of jumping.
    const [layoutAnimating, setLayoutAnimating] = useState(false);

    useEffect(() => {
        if (!isMiddlePanning) return;

        const finishMiddlePan = () => setIsMiddlePanning(false);
        window.addEventListener("pointerup", finishMiddlePan);
        window.addEventListener("pointercancel", finishMiddlePan);
        window.addEventListener("blur", finishMiddlePan);

        return () => {
            window.removeEventListener("pointerup", finishMiddlePan);
            window.removeEventListener("pointercancel", finishMiddlePan);
            window.removeEventListener("blur", finishMiddlePan);
        };
    }, [isMiddlePanning]);

    // Opening a diagram frames it. Waiting for measured nodes avoids fitting to a half-rendered
    // canvas, which left larger diagrams (such as a template) partly off screen.
    const nodesInitialized = useNodesInitialized();
    const didInitialFit = useRef(false);
    useEffect(() => {
        if (!nodesInitialized || didInitialFit.current) return;
        const frame = requestAnimationFrame(() => {
            didInitialFit.current = true;
            void fitView({ padding: "10%", maxZoom: 1 });
        });
        return () => cancelAnimationFrame(frame);
    }, [nodesInitialized, fitView]);

    // After an auto layout the result may extend past the screen: bring all of it into view.
    useEffect(() => {
        if (layoutRun === lastLayoutRun.current) return;
        lastLayoutRun.current = layoutRun;
        setLayoutAnimating(true);
        window.setTimeout(() => setLayoutAnimating(false), 380);
        const scope = storeApi.getState().layoutScope;
        const frame = requestAnimationFrame(() =>
            fitView({
                padding: "10%",
                maxZoom: 1,
                duration: 300,
                nodes: scope ? scope.map((id) => ({ id })) : undefined,
            }),
        );
        return () => cancelAnimationFrame(frame);
    }, [layoutRun, fitView, storeApi]);

    // Alignment is computed in canvas coordinates against every other visible node, so guides
    // line up (and are drawn in the right place) for nodes inside groups too. It reads the latest
    // store state because groups resize while a child is dragged and React Flow's copy can be a
    // frame old.
    function getAlignment(dragged: DiagramNode) {
        const latestNodes = storeApi.getState().document.nodes;
        const byId = new Map(latestNodes.map((node) => [node.id, node]));
        const node = byId.get(dragged.id) ?? dragged;
        const moving = collectDescendantIds(latestNodes, [node.id]);
        const ancestors = new Set<string>();
        for (let id = node.parentId; id; id = byId.get(id)?.parentId) ancestors.add(id);

        const toAbsolute = (item: DiagramNode) => ({
            ...item,
            position: getAbsolutePosition(item, byId),
        });
        const others = latestNodes
            .filter((item) => !moving.has(item.id) && !ancestors.has(item.id))
            .map(toAbsolute);
        const alignment = getNodeAlignment(toAbsolute(node), others, 16 / getZoom());
        if (!alignment) return { alignment: null, position: null };

        const origin = node.parentId
            ? getAbsolutePosition(byId.get(node.parentId)!, byId)
            : { x: 0, y: 0 };
        const position = {
            x: alignment.position.x - origin.x,
            y: alignment.position.y - origin.y,
        };
        const moved = position.x !== node.position.x || position.y !== node.position.y;
        return { alignment, position: moved ? { id: node.id, position } : null };
    }

    const handleNodeDrag: OnNodeDrag<DiagramNode> = (_, dragged, draggedNodes) => {
        if (draggedNodes.length !== 1) {
            setAlignment(null);
            return;
        }

        const { alignment: nextAlignment, position } = getAlignment(dragged);
        setAlignment(nextAlignment);
        if (position) {
            onNodesChange(
                new NodeChangeset<DiagramNode>([{ ...position, type: "position", dragging: true }]),
            );
        }
    };

    const handleNodeDragStop: OnNodeDrag<DiagramNode> = (_, dragged, draggedNodes) => {
        if (draggedNodes.length === 1) {
            const { position } = getAlignment(dragged);
            if (position) {
                onNodesChange(
                    new NodeChangeset<DiagramNode>([
                        { ...position, type: "position", dragging: false },
                    ]),
                );
            }
        }
        setAlignment(null);
    };

    function handleSelectionStart(event: MouseEvent) {
        marqueeStart.current = screenToFlowPosition({ x: event.clientX, y: event.clientY });
    }

    function handleSelectionEnd(event: MouseEvent) {
        const start = marqueeStart.current;
        marqueeStart.current = null;
        if (!start) return;

        const end = screenToFlowPosition({ x: event.clientX, y: event.clientY });
        finishMarqueeSelection({
            x: Math.min(start.x, end.x),
            y: Math.min(start.y, end.y),
            width: Math.abs(end.x - start.x),
            height: Math.abs(end.y - start.y),
        });
    }

    function handleDrop(event: DragEvent<HTMLDivElement>) {
        event.preventDefault();
        // WebKit can strip the custom MIME type when dropping onto the canvas.
        const text = event.dataTransfer.getData("text/plain");
        if (
            event.dataTransfer.types.includes(ARKO_FRAME_DRAG_TYPE) ||
            text === ARKO_FRAME_DRAG_TYPE
        ) {
            const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
            addFrameNode({
                x: position.x - FRAME_SIZE.width / 2,
                y: position.y - FRAME_SIZE.height / 2,
            });
            return;
        }
        if (
            event.dataTransfer.types.includes(ARKO_SEQUENCE_DRAG_TYPE) ||
            text === ARKO_SEQUENCE_DRAG_TYPE
        ) {
            const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
            addSequenceNode({
                x: position.x - STARTER_SEQUENCE_SIZE.width / 2,
                y: position.y - STARTER_SEQUENCE_SIZE.height / 2,
            });
            return;
        }
        const prefix = `${ARKO_SHAPE_DRAG_TYPE}:`;
        const shapeKind =
            event.dataTransfer.getData(ARKO_SHAPE_DRAG_TYPE) ||
            (text.startsWith(prefix) ? text.slice(prefix.length) : "");
        if (shapeKind) {
            const kind = shapeKinds.find((candidate) => candidate === shapeKind);
            if (!kind) return;
            const { width, height } = shapeKindDefinitions[kind];
            const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
            addShapeNode(kind, { x: position.x - width / 2, y: position.y - height / 2 });
            return;
        }
        const serializedData = event.dataTransfer.getData(ARKO_NODE_DATA_DRAG_TYPE);
        const itemId =
            event.dataTransfer.getData(ARKO_NODE_DRAG_TYPE) ||
            event.dataTransfer.getData("text/plain");
        const item = findNodeLibraryItem(itemId);
        let data = item?.createData();
        if (serializedData) {
            try {
                data = normalizeComponentNodeData(JSON.parse(serializedData));
            } catch {
                // Fall back to the registered item when another app supplies malformed drag data.
            }
        }
        if (!data) return;
        const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
        const { width, height } = getRecommendedComponentNodeDimensions(data);
        addComponentNode(data, { x: position.x - width / 2, y: position.y - height / 2 });
    }

    // The Text tool drops one text box where the canvas is clicked, ready to type into.
    function handlePaneClick(event: MouseEvent) {
        if (activeTool !== "text") return;
        const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
        const id = addShapeNode("text", {
            x: position.x,
            y: position.y - shapeKindDefinitions.text.height / 2,
        });
        storeApi.getState().requestShapeEdit(id);
        setActiveTool("select");
    }

    function fitCanvasSelection() {
        const selectedNodeIds = storeApi.getState().selectedNodeIds;
        if (selectedNodeIds.length === 0) return;
        void fitView({
            nodes: selectedNodeIds.map((id) => ({ id })),
            padding: "10%",
            maxZoom: 1.25,
            duration: 250,
        });
    }

    return (
        <ContextMenu>
            <ContextMenuTrigger
                render={
                    <div
                        ref={canvasRef}
                        className={cn(
                            "relative h-full min-w-0 flex-1 bg-muted/15",
                            isMiddlePanning && "arko-canvas-middle-panning",
                            activeTool === "hand" && "arko-canvas-hand-tool",
                            activeTool === "text" && "arko-canvas-text-tool",
                        )}
                        onPointerDownCapture={(event) => {
                            if (event.button === 1) setIsMiddlePanning(true);
                        }}
                        onDragOver={(event) => {
                            event.preventDefault();
                            event.dataTransfer.dropEffect = "copy";
                        }}
                        onDrop={handleDrop}
                    />
                }
            >
                <ReactFlow
                    nodes={shownNodes}
                    edges={shownEdges}
                    nodeTypes={nodeTypes}
                    edgeTypes={edgeTypes}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onConnect={connect}
                    onReconnect={(edge, connection) => reconnect(edge.id, connection)}
                    onNodeDragStart={() => {
                        setAlignment(null);
                        beginTransaction();
                    }}
                    onNodeMouseEnter={(_, node) => setHoveredNodeId(node.id)}
                    onNodeMouseLeave={() => setHoveredNodeId(null)}
                    onNodeDrag={handleNodeDrag}
                    onNodeDragStop={handleNodeDragStop}
                    onSelectionChange={({ nodes: selectedNodes, edges: selectedEdges }) =>
                        setSelection(
                            selectedNodes.map(({ id }) => id),
                            selectedEdges.map(({ id }) => id),
                        )
                    }
                    onSelectionStart={handleSelectionStart}
                    onSelectionEnd={handleSelectionEnd}
                    connectionMode={ConnectionMode.Loose}
                    selectionMode={SelectionMode.Partial}
                    onPaneClick={handlePaneClick}
                    selectionOnDrag={activeTool === "select"}
                    panOnDrag={activeTool === "hand" ? [0, 1] : [1]}
                    panActivationKeyCode={null}
                    nodesDraggable={activeTool === "select"}
                    elementsSelectable={activeTool === "select"}
                    multiSelectionKeyCode="Shift"
                    deleteKeyCode={null}
                    snapToGrid={canvasSettings.snapToGrid}
                    snapGrid={[16, 16]}
                    fitView
                    defaultViewport={initialViewport}
                    onMoveEnd={(_, nextViewport) => setViewport(nextViewport)}
                    fitViewOptions={{ padding: "10%", maxZoom: 1 }}
                    minZoom={0.05}
                    maxZoom={4}
                    proOptions={proOptions}
                    className={cn("arko-canvas", layoutAnimating && "arko-layout-animating")}
                >
                    {canvasSettings.gridVisible ? (
                        <Background
                            variant={BackgroundVariant.Dots}
                            gap={20}
                            size={1.8}
                            color="color-mix(in oklch, var(--muted-foreground) 22%, transparent)"
                        />
                    ) : null}
                    {alignment ? <AlignmentGuides alignment={alignment} /> : null}
                </ReactFlow>
                <CanvasToolbar
                    activeTool={activeTool}
                    canFitSelection={canFitSelection}
                    onToolChange={setActiveTool}
                    onZoomIn={() => void zoomIn({ duration: 150 })}
                    onZoomOut={() => void zoomOut({ duration: 150 })}
                    onFitSelection={fitCanvasSelection}
                    onFitView={() => void fitView({ padding: "10%", maxZoom: 1, duration: 250 })}
                    settings={canvasSettings}
                    onSettingChange={(setting, enabled) =>
                        setCanvasSettings((current) => ({ ...current, [setting]: enabled }))
                    }
                />
                {nodes.length === 0 ? (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                        <div className="max-w-64 text-center">
                            <span className="mx-auto mb-3 flex size-11 items-center justify-center rounded-2xl border bg-background/90 text-primary shadow-sm backdrop-blur-sm">
                                <Boxes className="size-5" strokeWidth={1.8} />
                            </span>
                            <p className="text-sm font-semibold">Start your diagram</p>
                            <p className="mt-1 text-xs leading-5 text-muted-foreground">
                                Drag System Component from the library or click it to add.
                            </p>
                        </div>
                    </div>
                ) : null}
            </ContextMenuTrigger>
            <SelectionContextMenu />
        </ContextMenu>
    );
}
