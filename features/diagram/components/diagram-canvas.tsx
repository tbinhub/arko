"use client";

import {
    Background,
    BackgroundVariant,
    ConnectionMode,
    ReactFlow,
    SelectionMode,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";

const proOptions = { hideAttribution: true } as const;

export function DiagramCanvas() {
    const nodes = useDiagramStore((state) => state.document.nodes);
    const edges = useDiagramStore((state) => state.document.edges);
    const onNodesChange = useDiagramStore((state) => state.onNodesChange);
    const onEdgesChange = useDiagramStore((state) => state.onEdgesChange);
    const connect = useDiagramStore((state) => state.connect);
    const setSelection = useDiagramStore((state) => state.setSelection);
    const beginTransaction = useDiagramStore((state) => state.beginTransaction);
    const setViewport = useDiagramStore((state) => state.setViewport);
    const viewport = useDiagramStore((state) => state.document.viewport);
    return (
        <div className="min-w-0 flex-1 bg-muted/20">
            <ReactFlow
                nodes={nodes}
                edges={edges}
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
                    size={1.2}
                    color="var(--border)"
                />
            </ReactFlow>
        </div>
    );
}
