"use client";

import { useRef } from "react";
import { cn } from "cn";

const MIN_WIDTH = 380;
// Fourteen colors with their gaps and the padding around them and nothing to spare
const MAX_WIDTH = 14 * 36 + 13 * 6 + 70;
// The canvas keeps enough room for its toolbar
const MIN_CANVAS = 450;
// Space around the panel card inside its column
const PANEL_MARGIN = 12;
const KEY_STEP = 20;

/** The draggable inner edge of a side panel. A double click brings the first width back. */
export function PanelResizer({
    label,
    side,
    width,
    reserved,
    onResize,
    onResizingChange,
}: {
    label: string;
    side: "left" | "right";
    width: number;
    reserved: number;
    onResize: (width: number) => void;
    onResizingChange: (resizing: boolean) => void;
}) {
    const start = useRef<{ x: number; width: number }>(null);
    const first = useRef(width);
    // Moving toward the canvas widens the panel
    const way = side === "left" ? 1 : -1;
    // A scrollbar that takes room in the panel is added on top
    const scrollbar = () => {
        const scroller = document.querySelector<HTMLElement>("[data-inspector-scroll]");
        return side === "right" && scroller ? scroller.offsetWidth - scroller.clientWidth : 0;
    };
    // The other panel and a strip of canvas keep their room
    const resize = (next: number) =>
        onResize(
            Math.max(
                MIN_WIDTH,
                Math.min(MAX_WIDTH + scrollbar(), window.innerWidth - reserved - MIN_CANVAS, next),
            ),
        );
    const stop = () => {
        start.current = null;
        onResizingChange(false);
    };

    return (
        <div
            role="separator"
            aria-label={label}
            aria-orientation="vertical"
            aria-valuenow={width}
            aria-valuemin={MIN_WIDTH}
            aria-valuemax={MAX_WIDTH}
            tabIndex={0}
            className={cn(
                "arko-resize-handle group absolute inset-y-3 z-30 flex w-3 cursor-col-resize touch-none justify-center outline-none",
                side === "left" ? "-translate-x-1/2" : "translate-x-1/2",
            )}
            // Sits on the visible edge of the card
            style={{ [side]: width - PANEL_MARGIN }}
            onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                start.current = { x: event.clientX, width };
                onResizingChange(true);
            }}
            onPointerMove={(event) => {
                if (!start.current) return;
                resize(start.current.width + (event.clientX - start.current.x) * way);
            }}
            onPointerUp={stop}
            onPointerCancel={stop}
            onDoubleClick={() => onResize(first.current)}
            onKeyDown={(event) => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                event.preventDefault();
                // Keeps the arrow from also moving what is selected on the canvas
                event.stopPropagation();
                resize(width + (event.key === "ArrowRight" ? KEY_STEP : -KEY_STEP) * way);
            }}
        >
            <span className="w-0.5 rounded-full bg-transparent transition-colors group-hover:bg-border group-focus-visible:bg-ring group-active:bg-ring" />
        </div>
    );
}
