import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
/** A row being dragged within one section (a class section or a table's columns). */
export type Drag = { section: string; from: number; to: number };
export function MemberGrip({
    label,
    section,
    index,
    count,
    drag,
    setDrag,
    move,
}: {
    label: string;
    section: string;
    index: number;
    count: number;
    drag: Drag | null;
    setDrag: (drag: Drag | null) => void;
    move: (from: number, to: number) => void;
}) {
    return (
        <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            data-node-export-exclude
            aria-label={label}
            className="absolute right-12 z-10 w-4 touch-none cursor-grab opacity-0 group-hover/row:opacity-75 focus-visible:opacity-100"
            onKeyDown={(event) => {
                if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                event.preventDefault();
                event.stopPropagation();
                move(index, index + (event.key === "ArrowUp" ? -1 : 1));
            }}
            onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                setDrag({ section, from: index, to: index });
            }}
            onPointerMove={(event) => {
                if (!drag || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const rect = event.currentTarget.parentElement!.getBoundingClientRect();
                const to = Math.max(
                    0,
                    Math.min(
                        count - 1,
                        drag.from + Math.floor((event.clientY - rect.top) / rect.height),
                    ),
                );
                if (drag.to !== to) setDrag({ ...drag, to });
            }}
            onPointerUp={() => {
                if (drag) move(drag.from, drag.to);
                setDrag(null);
            }}
            onLostPointerCapture={() => setDrag(null)}
        >
            <GripVertical />
        </Button>
    );
}
