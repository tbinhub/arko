"use client";

import {
    Background,
    BackgroundVariant,
    ConnectionMode,
    getNodesBounds,
    getViewportForBounds,
    ReactFlow,
    ReactFlowProvider,
    useReactFlow,
    type EdgeTypes,
    type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useRef } from "react";
import { ConnectionEdgeComponent } from "@/features/diagram/edges/connection/connection-edge";
import { ComponentNodeComponent } from "@/features/diagram/nodes/component/component-node";
import { GroupNodeComponent } from "@/features/diagram/nodes/group/group-node";
import type { DiagramDocument } from "@/features/diagram/model/types";
import {
    DiagramStoreProvider,
    useDiagramStore,
} from "@/features/diagram/store/diagram-store-provider";

const nodeTypes: NodeTypes = { component: ComponentNodeComponent, group: GroupNodeComponent };
const edgeTypes: EdgeTypes = { connection: ConnectionEdgeComponent };
const proOptions = { hideAttribution: true } as const;

function ReadOnlyCanvas({ label }: { label: string }) {
    const canvasRef = useRef<HTMLDivElement>(null);
    const nodes = useDiagramStore((state) => state.document.nodes);
    const edges = useDiagramStore((state) => state.document.edges);
    const { setViewport, viewportInitialized } = useReactFlow();

    const fitDocument = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || !viewportInitialized) return;

        const { width, height } = canvas.getBoundingClientRect();
        if (width === 0 || height === 0) return;

        const bounds = getNodesBounds(nodes);
        const viewport = getViewportForBounds(bounds, width, height, 0.2, 0.85, "8%");
        void setViewport(viewport);
    }, [nodes, setViewport, viewportInitialized]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !viewportInitialized) return;

        const frame = requestAnimationFrame(fitDocument);
        const observer = new ResizeObserver(fitDocument);
        observer.observe(canvas);

        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, [fitDocument, viewportInitialized]);

    return (
        <div ref={canvasRef} className="size-full">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                nodesDraggable={false}
                nodesConnectable={false}
                elementsSelectable={false}
                nodesFocusable={false}
                edgesFocusable={false}
                connectionMode={ConnectionMode.Loose}
                panOnDrag={[0, 1]}
                minZoom={0.2}
                maxZoom={1.4}
                proOptions={proOptions}
                aria-label={label}
                className="arko-canvas [&_.react-flow__edge]:pointer-events-none [&_.react-flow__handle]:pointer-events-none! [&_.react-flow__handle]:opacity-0! [&_.react-flow__node]:pointer-events-none"
            >
                <Background
                    variant={BackgroundVariant.Dots}
                    gap={20}
                    size={1.8}
                    color="color-mix(in oklch, var(--muted-foreground) 22%, transparent)"
                />
            </ReactFlow>
        </div>
    );
}

export function ReadOnlyDiagram({ document, label }: { document: DiagramDocument; label: string }) {
    return (
        <DiagramStoreProvider initialDocument={document}>
            <ReactFlowProvider>
                <ReadOnlyCanvas label={label} />
            </ReactFlowProvider>
        </DiagramStoreProvider>
    );
}
