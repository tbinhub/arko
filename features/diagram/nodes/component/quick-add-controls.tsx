"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { cn } from "cn";
import {
    useDiagramStore,
    useDiagramStoreApi,
} from "@/features/diagram/store/diagram-store-provider";
import { findQuickAddSlot, type QuickAddSide } from "./quick-add";

const buttons: ReadonlyArray<{ side: QuickAddSide; icon: ReactNode; className: string }> = [
    {
        side: "top",
        icon: <ArrowUp className="size-3.5" strokeWidth={2.25} />,
        className: "-top-9 left-1/2 -translate-x-1/2",
    },
    {
        side: "right",
        icon: <ArrowRight className="size-3.5" strokeWidth={2.25} />,
        className: "-right-9 top-1/2 -translate-y-1/2",
    },
    {
        side: "bottom",
        icon: <ArrowDown className="size-3.5" strokeWidth={2.25} />,
        className: "-bottom-9 left-1/2 -translate-x-1/2",
    },
    {
        side: "left",
        icon: <ArrowLeft className="size-3.5" strokeWidth={2.25} />,
        className: "-left-9 top-1/2 -translate-y-1/2",
    },
];

type Ghost = {
    side: QuickAddSide;
    offset: { x: number; y: number };
    width: number;
    height: number;
};

// A faded copy of the node that would be added, with the line that would join it
function QuickAddGhost({ ghost, width, height }: { ghost: Ghost; width: number; height: number }) {
    const { side } = ghost;
    const from = {
        right: { x: width, y: height / 2 },
        left: { x: 0, y: height / 2 },
        top: { x: width / 2, y: 0 },
        bottom: { x: width / 2, y: height },
    }[side];
    const { x: gx, y: gy } = ghost.offset;
    const to = {
        right: { x: gx, y: gy + ghost.height / 2 },
        left: { x: gx + ghost.width, y: gy + ghost.height / 2 },
        top: { x: gx + ghost.width / 2, y: gy + ghost.height },
        bottom: { x: gx + ghost.width / 2, y: gy },
    }[side];
    const horizontal = side === "left" || side === "right";
    const middle = horizontal ? (from.x + to.x) / 2 : (from.y + to.y) / 2;
    const path = horizontal
        ? `M${from.x},${from.y} L${middle},${from.y} L${middle},${to.y} L${to.x},${to.y}`
        : `M${from.x},${from.y} L${from.x},${middle} L${to.x},${middle} L${to.x},${to.y}`;
    return (
        <div
            data-node-export-exclude
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-20 opacity-60"
        >
            <svg className="absolute top-0 left-0 overflow-visible" width="1" height="1">
                <defs>
                    <marker
                        id="quick-add-head"
                        viewBox="0 0 12 12"
                        markerWidth="12"
                        markerHeight="12"
                        refX="10"
                        refY="6"
                        orient="auto"
                        markerUnits="userSpaceOnUse"
                    >
                        <path d="M1.8 1 L10.4 6 L1.8 11 L3.6 6 Z" className="fill-primary" />
                    </marker>
                </defs>
                <path
                    d={path}
                    fill="none"
                    className="stroke-primary"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    markerEnd="url(#quick-add-head)"
                />
            </svg>
            <div
                className="absolute rounded-xl border-2 border-dashed border-primary bg-primary/10"
                style={{ left: gx, top: gy, width: ghost.width, height: ghost.height }}
            />
        </div>
    );
}

// Arrow buttons around the only selected node. Pointing at one shows the node it would add and
// a click adds it with the line that joins them.
export function QuickAddControls({
    id,
    width,
    height,
}: {
    id: string;
    width: number;
    height: number;
}) {
    const addConnectedNode = useDiagramStore((state) => state.addConnectedNode);
    const soleSelection = useDiagramStore((state) => state.selectedNodeIds.length === 1);
    const storeApi = useDiagramStoreApi();
    const [ghost, setGhost] = useState<Ghost | null>(null);
    if (!soleSelection) return null;

    return (
        <>
            {ghost ? <QuickAddGhost ghost={ghost} width={width} height={height} /> : null}
            {buttons.map(({ side, icon, className }) => (
                <button
                    key={side}
                    type="button"
                    data-node-export-exclude
                    aria-label={`Add a node to the ${side}`}
                    className={cn(
                        "nodrag nopan absolute z-30 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform hover:scale-110",
                        className,
                    )}
                    onPointerEnter={() => {
                        const { nodes, edges } = storeApi.getState().document;
                        const slot = findQuickAddSlot(nodes, id, side, edges);
                        setGhost(
                            slot
                                ? {
                                      side,
                                      offset: slot.offset,
                                      width: slot.width,
                                      height: slot.height,
                                  }
                                : null,
                        );
                    }}
                    onPointerLeave={() => setGhost(null)}
                    onClick={(event) => {
                        event.stopPropagation();
                        setGhost(null);
                        addConnectedNode(id, side);
                    }}
                >
                    {icon}
                </button>
            ))}
        </>
    );
}
