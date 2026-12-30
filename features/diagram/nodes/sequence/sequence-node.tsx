"use client";

import { memo, useMemo, useState, type MouseEvent } from "react";
import { Plus } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { NodeToolbar, Position, type NodeProps } from "@xyflow/react";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { SequenceToolbar } from "@/features/diagram/components/sequence-toolbar";
import { SelectionContextMenu } from "@/features/diagram/components/selection-context-menu";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import type { InlineRowEnd } from "../shared/inline-row-input";
import { SequenceDragOverlay, SequenceMessageEnds } from "./sequence-drag-overlay";
import { SequenceDrawing } from "./sequence-drawing";
import { SequenceEditor, TITLE_PART_ID } from "./sequence-editor";
import { sequencePalette } from "./sequence-palette";
import { SequenceHitLayer, type SequencePartKind } from "./sequence-hit-layer";
import { layoutSequence, SEQUENCE_SIDE_PADDING } from "./sequence-layout";
import {
    addParticipant,
    createParticipant,
    fragmentRange,
    SEQUENCE_MAX_PARTICIPANTS,
    setPartText,
    stepRange,
    type SequenceNodeData,
} from "./sequence-model";
import type { SequenceNode } from "./sequence-node.factory";
import { useSequenceDrag, type SequenceDrag } from "./use-sequence-drag";

const ADD_BUTTON_SIZE = 18;

// A fragment takes everything inside it along
function draggedParts(data: SequenceNodeData, drag: SequenceDrag | null): string[] {
    if (!drag || drag.kind === "create") return [];
    const index = data.steps.findIndex((step) => step.id === drag.id);
    const range = data.steps[index]?.type === "open" ? fragmentRange(data.steps, index) : null;
    return range ? data.steps.slice(range.start, range.end + 1).map((step) => step.id) : [drag.id];
}

export const SequenceNodeComponent = memo(function SequenceNodeComponent({
    id,
    data,
    selected,
}: NodeProps<SequenceNode>) {
    const reduceMotion = useReducedMotion();
    const layout = useMemo(() => layoutSequence(data), [data]);
    const selectNode = useDiagramStore((state) => state.selectComponentNode);
    const selectPart = useDiagramStore((state) => state.selectSequencePart);
    const names = new Map(data.participants.map((item) => [item.id, item.label]));
    const soleSelection = useDiagramStore((state) => state.selectedNodeIds.length === 1);
    const update = useDiagramStore((state) => state.updateSequenceNode);
    const picked = useDiagramStore((state) =>
        state.selectedSequencePart?.nodeId === id ? state.selectedSequencePart : null,
    );
    const range = picked?.endId ? stepRange(data.steps, picked.id, picked.endId) : null;
    const selectedPartIds = range
        ? data.steps.slice(range.start, range.end + 1).map((step) => step.id)
        : picked
          ? [picked.id]
          : [];
    const selectedPartId = picked && !picked.endId ? picked.id : null;
    const [editingPartId, setEditingPartId] = useState<string | null>(null);
    const active = Boolean(selected) && soleSelection && !data.locked;
    const { drag, handlers, startPress, isClickAfterDrag } = useSequenceDrag({
        nodeId: id,
        data,
        layout,
        active,
        onCreate: (messageId) => {
            selectPart({ nodeId: id, kind: "step", id: messageId });
            setEditingPartId(messageId);
        },
    });
    const lastColumn = layout.columns[layout.columns.length - 1];

    function partAt(target: EventTarget | null) {
        const element =
            target instanceof Element ? target.closest<HTMLElement>("[data-sequence-part]") : null;
        const partId = element?.dataset.sequencePart;
        const kind = element?.dataset.sequenceKind as SequencePartKind | undefined;
        return partId && kind && kind !== "lifeline" ? { id: partId, kind } : null;
    }

    function handleAddParticipant() {
        const participant = createParticipant();
        update(id, (current) => addParticipant(current, participant));
        selectPart({ nodeId: id, kind: "participant", id: participant.id });
    }

    function handleClick(event: MouseEvent) {
        // The add button picks its own part
        if (event.target instanceof Element && event.target.closest("button")) return;
        if (isClickAfterDrag()) return;
        const part = partAt(event.target);
        // Shift picks every step from the one already picked to this one
        if (event.shiftKey && part && part.kind !== "participant") {
            if (picked?.kind === "step" && picked.id !== part.id) {
                // The canvas would read this as taking the block out of the selection
                event.stopPropagation();
                return selectPart({ ...picked, endId: part.id });
            }
        }
        selectPart(
            part
                ? {
                      nodeId: id,
                      id: part.id,
                      kind: part.kind === "participant" ? "participant" : "step",
                  }
                : null,
        );
    }

    function handleDoubleClick(event: MouseEvent<HTMLDivElement>) {
        if (data.locked) return;
        // The hit areas may only just have appeared so look at what is under the pointer now
        const under = document.elementFromPoint(event.clientX, event.clientY);
        const part = partAt(under);
        if (part) return setEditingPartId(part.id);
        if (under?.closest("[data-sequence-title]")) setEditingPartId(TITLE_PART_ID);
    }

    function endEdit(end: InlineRowEnd, value: string) {
        const partId = editingPartId;
        setEditingPartId(null);
        if (partId && end !== "escape")
            update(id, (current) => setPartText(current, partId, value));
    }

    return (
        <>
            {/* The name of the block sits above it so the toolbar goes higher than that */}
            <NodeToolbar
                isVisible={selected && soleSelection && !drag}
                position={Position.Top}
                offset={46}
            >
                <SequenceToolbar id={id} data={data} />
            </NodeToolbar>
            <ContextMenu>
                <ContextMenuTrigger
                    render={
                        <motion.div
                            aria-label={`Sequence: ${data.title}`}
                            initial={reduceMotion ? false : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.16, ease: "easeOut" }}
                            // Shift clicks must reach the parts and not start a canvas selection
                            className="nokey relative size-full rounded-2xl select-none"
                            onPointerDownCapture={startPress}
                            onClick={handleClick}
                            onDoubleClick={handleDoubleClick}
                            onContextMenu={(event) => {
                                event.stopPropagation();
                                selectNode(id);
                                selectPart(null);
                            }}
                        />
                    }
                >
                    <SequenceDrawing
                        data={data}
                        layout={layout}
                        selectedPartIds={selectedPartIds}
                        editingPartId={editingPartId}
                        draggedPartIds={draggedParts(data, drag)}
                        selected={selected}
                    />
                    {active ? (
                        <div
                            data-node-export-exclude
                            className="pointer-events-none absolute inset-0"
                            {...handlers}
                        >
                            <SequenceHitLayer layout={layout} />
                            {/* Drag helpers take the line color of the palette */}
                            <div className={sequencePalette(data.preset).line}>
                                {drag ? (
                                    <SequenceDragOverlay data={data} layout={layout} drag={drag} />
                                ) : null}
                                {selectedPartId ? (
                                    <SequenceMessageEnds
                                        layout={layout}
                                        messageId={selectedPartId}
                                        drag={drag}
                                    />
                                ) : null}
                            </div>
                            {!drag && data.participants.length < SEQUENCE_MAX_PARTICIPANTS ? (
                                <button
                                    type="button"
                                    aria-label="Add new item"
                                    data-node-export-exclude
                                    className="nodrag nopan pointer-events-auto absolute flex items-center justify-center rounded-full border bg-background text-muted-foreground outline-none hover:border-foreground/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                                    style={{
                                        // Halfway between the last participant and the border
                                        left:
                                            lastColumn.left +
                                            lastColumn.width +
                                            (SEQUENCE_SIDE_PADDING - ADD_BUTTON_SIZE) / 2,
                                        top:
                                            lastColumn.top +
                                            (lastColumn.height - ADD_BUTTON_SIZE) / 2,
                                        width: ADD_BUTTON_SIZE,
                                        height: ADD_BUTTON_SIZE,
                                    }}
                                    onClick={handleAddParticipant}
                                >
                                    <Plus className="size-3" />
                                </button>
                            ) : null}
                        </div>
                    ) : null}
                    {editingPartId && !data.locked ? (
                        <SequenceEditor
                            data={data}
                            layout={layout}
                            partId={editingPartId}
                            onEnd={endEdit}
                        />
                    ) : null}
                    {/* The drawing is hidden from screen readers so the messages are listed here */}
                    <ul className="sr-only">
                        {data.steps.map((step) =>
                            step.type === "message" ? (
                                <li key={step.id}>
                                    {names.get(step.from)} to {names.get(step.to)}: {step.label}
                                </li>
                            ) : null,
                        )}
                    </ul>
                </ContextMenuTrigger>
                <SelectionContextMenu groupId={id} locked={data.locked} />
            </ContextMenu>
        </>
    );
});
