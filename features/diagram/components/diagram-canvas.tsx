"use client";

import {
    Background,
    BackgroundVariant,
    ConnectionMode,
    ReactFlow,
    SelectionMode,
    useReactFlow,
    type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useRef, type DragEvent } from "react";
import { Boxes } from "lucide-react";
import { ComponentNodeComponent } from "@/features/diagram/nodes/component/component-node";
import { ARKO_NODE_DRAG_TYPE, findNodeLibraryItem } from "@/features/diagram/library/node-library";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";

const proOptions = { hideAttribution: true } as const;
const nodeTypes: NodeTypes = { component: ComponentNodeComponent };

export function DiagramCanvas() {
    const canvasRef = useRef<HTMLDivElement>(null);
    const nodes = useDiagramStore((state) => state.document.nodes);
    const edges = useDiagramStore((state) => state.document.edges);
    const onNodesChange = useDiagramStore((state) => state.onNodesChange);
    const onEdgesChange = useDiagramStore((state) => state.onEdgesChange);
    const connect = useDiagramStore((state) => state.connect);
    const setSelection = useDiagramStore((state) => state.setSelection);
    const beginTransaction = useDiagramStore((state) => state.beginTransaction);
    const setViewport = useDiagramStore((state) => state.setViewport);
    const viewport = useDiagramStore((state) => state.document.viewport);
    const addComponentNode = useDiagramStore((state) => state.addComponentNode);
    const { screenToFlowPosition } = useReactFlow();

    function handleDrop(event: DragEvent<HTMLDivElement>) {
        event.preventDefault();
        const itemId =
            event.dataTransfer.getData(ARKO_NODE_DRAG_TYPE) ||
            event.dataTransfer.getData("text/plain");
        const item = findNodeLibraryItem(itemId);
        if (!item) return;
        const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
        addComponentNode(item.createData(), { x: position.x - 112, y: position.y - 36 });
    }

    return (
        <div
            ref={canvasRef}
            className="relative h-full min-w-0 flex-1 bg-muted/15"
            onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "copy";
            }}
            onDrop={handleDrop}
        >
            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={connect}
                onNodeDragStart={beginTransaction}
                onSelectionChange={({ nodes: selectedNodes, edges: selectedEdges }) =>
                    setSelection(
                        selectedNodes.map(({ id }) => id),
                        selectedEdges.map(({ id }) => id),
                    )
                }
                connectionMode={ConnectionMode.Loose}
                selectionMode={SelectionMode.Partial}
                deleteKeyCode={null}
                snapToGrid
                snapGrid={[16, 16]}
                fitView
                defaultViewport={viewport}
                onMoveEnd={(_, nextViewport) => setViewport(nextViewport)}
                fitViewOptions={{ padding: 0.25, maxZoom: 1 }}
                minZoom={0.2}
                maxZoom={2}
                proOptions={proOptions}
                className="arko-canvas"
            >
                <Background
                    variant={BackgroundVariant.Dots}
                    gap={20}
                    size={1.8}
                    color="color-mix(in oklch, var(--muted-foreground) 22%, transparent)"
                />
            </ReactFlow>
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
        </div>
    );
}
