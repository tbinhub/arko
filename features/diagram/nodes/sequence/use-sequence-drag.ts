import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import type { SequencePartKind } from "./sequence-hit-layer";
import { nearestColumn, stepGapAt, type SequenceLayout } from "./sequence-layout";
import {
    createMessage,
    insertSteps,
    messageKindAt,
    moveParticipant,
    moveStep,
    setMessageEnd,
    type MessageKind,
    type SequenceNodeData,
} from "./sequence-model";

const DRAG_THRESHOLD = 4;
const SELF_MESSAGE_REACH = 24;

type MessageEnd = "from" | "to";

// A target of null means that letting go there changes nothing
export type SequenceDrag =
    | { kind: "step"; id: string; gap: number }
    | { kind: "participant"; id: string; index: number; x: number }
    | {
          kind: "create";
          from: string;
          to: string | null;
          gap: number;
          message: MessageKind;
          x: number;
          y: number;
      }
    | { kind: "end"; id: string; end: MessageEnd; to: string | null; x: number };

type Gesture = {
    phase: "pressed" | "dragging" | "done";
    pointerId: number;
    clientX: number;
    clientY: number;
    part: { id: string; kind: SequencePartKind; end?: MessageEnd };
    // How far from the middle of a participant it was grabbed
    grab: number;
};

type Point = { x: number; y: number };

// The canvas zoom scales the block so the pointer is brought back to its own size
function toLocal(root: HTMLElement, layout: SequenceLayout, event: PointerEvent): Point {
    const rect = root.getBoundingClientRect();
    const scale = rect.width / layout.width;
    return { x: (event.clientX - rect.left) / scale, y: (event.clientY - rect.top) / scale };
}

// The participant an arrow points at where the same one counts only once the pointer went right
function arrowTarget(layout: SequenceLayout, fixed: string, x: number) {
    const column = nearestColumn(layout, x);
    return column.id === fixed && x <= column.x + SELF_MESSAGE_REACH ? null : column.id;
}

function readDrag(
    data: SequenceNodeData,
    layout: SequenceLayout,
    { part, grab }: Gesture,
    { x, y }: Point,
): SequenceDrag | null {
    if (part.kind === "participant") {
        const center = x - grab;
        const index = layout.columns.filter(
            (column) => column.id !== part.id && column.x < center,
        ).length;
        return { kind: "participant", id: part.id, index, x: center };
    }
    const gap = stepGapAt(layout, y);
    if (part.kind === "lifeline") {
        const to = arrowTarget(layout, part.id, x);
        const message = to ? messageKindAt(data, gap, part.id, to) : "sync";
        return { kind: "create", from: part.id, to, gap, message, x, y };
    }
    if (part.kind === "end") {
        const step = data.steps.find((item) => item.id === part.id);
        if (step?.type !== "message" || !part.end) return null;
        const fixed = part.end === "from" ? step.to : step.from;
        return {
            kind: "end",
            id: part.id,
            end: part.end,
            to: arrowTarget(layout, fixed, x),
            x,
        };
    }
    return { kind: "step", id: part.id, gap };
}

export function useSequenceDrag({
    nodeId,
    data,
    layout,
    active,
    onCreate,
}: {
    nodeId: string;
    data: SequenceNodeData;
    layout: SequenceLayout;
    active: boolean;
    onCreate: (messageId: string) => void;
}) {
    const update = useDiagramStore((state) => state.updateSequenceNode);
    const gesture = useRef<Gesture | null>(null);
    const [drag, setDrag] = useState<SequenceDrag | null>(null);
    // A block that loses its selection or gets locked drops the drag as well
    if (!active && drag) setDrag(null);
    const dragging = drag !== null;

    useEffect(() => {
        if (!dragging) return;
        function onKeyDown(event: KeyboardEvent) {
            if (event.key !== "Escape") return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (gesture.current) gesture.current.phase = "done";
            setDrag(null);
        }
        window.addEventListener("keydown", onKeyDown, true);
        return () => window.removeEventListener("keydown", onKeyDown, true);
    }, [dragging]);

    function onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.button !== 0 || !event.isPrimary || !(event.target instanceof Element)) return;
        const element = event.target.closest<HTMLElement>("[data-sequence-part]");
        const { sequencePart: id, sequenceKind, sequenceEnd } = element?.dataset ?? {};
        const kind = sequenceKind as SequencePartKind | undefined;
        if (!element || !id || !kind) return;
        event.stopPropagation();
        if (kind === "else") return;
        element.setPointerCapture(event.pointerId);
        const column = layout.columns.find((item) => item.id === id);
        gesture.current = {
            phase: "pressed",
            pointerId: event.pointerId,
            clientX: event.clientX,
            clientY: event.clientY,
            part: { id, kind, end: sequenceEnd as MessageEnd | undefined },
            grab: column ? toLocal(event.currentTarget, layout, event).x - column.x : 0,
        };
    }

    function onPointerMove(event: PointerEvent<HTMLElement>) {
        const current = gesture.current;
        if (!current || current.phase === "done" || current.pointerId !== event.pointerId) return;
        // A native menu can take the release away
        if (event.buttons === 0) return cancel();
        const distance = Math.hypot(
            event.clientX - current.clientX,
            event.clientY - current.clientY,
        );
        if (current.phase === "pressed" && distance < DRAG_THRESHOLD) return;
        current.phase = "dragging";
        setDrag(readDrag(data, layout, current, toLocal(event.currentTarget, layout, event)));
    }

    function onPointerUp(event: PointerEvent<HTMLElement>) {
        const current = gesture.current;
        if (current?.phase !== "dragging" || current.pointerId !== event.pointerId) return;
        current.phase = "done";
        setDrag(null);
        const drop = readDrag(data, layout, current, toLocal(event.currentTarget, layout, event));
        if (drop) commit(drop);
    }

    function commit(drop: SequenceDrag) {
        if (drop.kind === "step") {
            update(nodeId, (latest) => moveStep(latest, drop.id, drop.gap));
        } else if (drop.kind === "participant") {
            update(nodeId, (latest) => moveParticipant(latest, drop.id, drop.index));
        } else if (drop.to === null) {
            return;
        } else if (drop.kind === "end") {
            const { id, end, to } = drop;
            update(nodeId, (latest) => setMessageEnd(latest, id, end, to));
        } else {
            const message = createMessage(drop.from, drop.to, drop.message);
            // A full block takes no more rows
            if (insertSteps(data, drop.gap, [message]) === data) return;
            update(nodeId, (latest) => insertSteps(latest, drop.gap, [message]));
            onCreate(message.id);
        }
    }

    function cancel() {
        if (gesture.current?.phase === "dragging") gesture.current.phase = "done";
        setDrag(null);
    }

    return {
        drag: active ? drag : null,
        handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: cancel },
        // Every press starts clean so only the click right after a drag is ignored
        startPress: (event: PointerEvent) => {
            if (event.isPrimary) gesture.current = null;
        },
        isClickAfterDrag: () => gesture.current !== null && gesture.current.phase !== "pressed",
    };
}
