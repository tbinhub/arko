import {
    gapPosition,
    SELF_MESSAGE_HEIGHT,
    SELF_MESSAGE_WIDTH,
    type SequenceLayout,
} from "./sequence-layout";
import { ArrowHead, ParticipantBox } from "./sequence-drawing";
import { moveStep, type MessageKind, type SequenceNodeData } from "./sequence-model";
import type { SequenceDrag } from "./use-sequence-drag";

const EDGE = 12;
const END_DOT_SIZE = 10;

type Line = { x1: number; x2: number; y1: number; y2: number };

// Where the dragged step or participant would land or nothing when it would stay in place
function dropLine(data: SequenceNodeData, layout: SequenceLayout, drag: SequenceDrag): Line | null {
    if (drag.kind === "step") {
        if (moveStep(data, drag.id, drag.gap) === data) return null;
        const y = gapPosition(layout, drag.gap);
        return { x1: EDGE, x2: layout.width - EDGE, y1: y, y2: y };
    }
    if (drag.kind !== "participant") return null;
    const { columns } = layout;
    const from = columns.findIndex((column) => column.id === drag.id);
    if (from < 0 || from === drag.index) return null;
    const after = drag.index > from ? drag.index : drag.index - 1;
    const left = columns[after];
    const right = columns[after + 1];
    const x =
        left && right
            ? (left.left + left.width + right.left) / 2
            : left
              ? left.left + left.width + EDGE
              : right.left - EDGE;
    return { x1: x, x2: x, y1: layout.participantTop - EDGE, y2: layout.lifelineBottom };
}

type Draft = {
    x1: number;
    x2: number;
    y: number;
    self: boolean;
    target: string | null;
    kind: MessageKind;
};

function draftArrow(
    data: SequenceNodeData,
    layout: SequenceLayout,
    drag: SequenceDrag,
): Draft | null {
    const columnX = (id: string) => layout.columns.find((column) => column.id === id)?.x;
    if (drag.kind === "create") {
        const x1 = columnX(drag.from);
        if (x1 === undefined) return null;
        return {
            x1,
            x2: drag.x,
            y: drag.y,
            self: drag.from === drag.to,
            target: drag.to,
            kind: drag.message,
        };
    }
    if (drag.kind !== "end") return null;
    const step = data.steps.find((item) => item.id === drag.id);
    const y = layout.messages.find((item) => item.id === drag.id)?.y;
    if (step?.type !== "message" || y === undefined) return null;
    const fixed = drag.end === "from" ? step.to : step.from;
    const x = columnX(fixed);
    if (x === undefined) return null;
    return {
        x1: drag.end === "from" ? drag.x : x,
        x2: drag.end === "from" ? x : drag.x,
        y,
        self: drag.to === fixed,
        target: drag.to,
        kind: step.kind,
    };
}

function DraftArrow({ draft, x }: { draft: Draft; x: number }) {
    const { x1, x2, y, self } = draft;
    const direction = self || x2 < x1 ? -1 : 1;
    return (
        <g opacity={draft.target ? 1 : 0.4}>
            <path
                d={
                    self
                        ? `M${x} ${y}H${x + SELF_MESSAGE_WIDTH}V${y + SELF_MESSAGE_HEIGHT}H${x}`
                        : `M${x1} ${y}H${x2 - direction * 1.5}`
                }
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeDasharray={draft.kind === "reply" ? "6 4" : undefined}
            />
            <ArrowHead
                x={self ? x : x2}
                y={self ? y + SELF_MESSAGE_HEIGHT : y}
                direction={direction}
                open={draft.kind !== "sync"}
            />
        </g>
    );
}

// Shows what letting go would do and never takes the pointer itself
export function SequenceDragOverlay({
    data,
    layout,
    drag,
}: {
    data: SequenceNodeData;
    layout: SequenceLayout;
    drag: SequenceDrag;
}) {
    const line = dropLine(data, layout, drag);
    const draft = draftArrow(data, layout, drag);
    const target = layout.columns.find((column) => column.id === draft?.target);
    const moved =
        drag.kind === "participant" ? data.participants.find((item) => item.id === drag.id) : null;
    const movedColumn = layout.columns.find((column) => column.id === moved?.id);
    return (
        <div data-node-export-exclude aria-hidden="true" className="absolute inset-0">
            <svg
                width={layout.width}
                height={layout.height}
                className="absolute inset-0 overflow-visible"
            >
                {target ? (
                    <line
                        data-sequence-drop-target
                        x1={target.x}
                        x2={target.x}
                        y1={layout.lifelineTop}
                        y2={layout.lifelineBottom}
                        className="stroke-current"
                        strokeWidth={2}
                    />
                ) : null}
                {draft ? <DraftArrow draft={draft} x={target?.x ?? draft.x1} /> : null}
                {line ? (
                    <line
                        data-sequence-drop-line
                        {...line}
                        className="stroke-current"
                        strokeWidth={2}
                        strokeLinecap="round"
                    />
                ) : null}
            </svg>
            {moved && movedColumn && drag.kind === "participant" ? (
                <ParticipantBox
                    participant={moved}
                    left={drag.x - movedColumn.width / 2}
                    top={movedColumn.top}
                    width={movedColumn.width}
                    height={movedColumn.height}
                    palette={data.preset}
                    className="opacity-70 shadow-md"
                />
            ) : null}
        </div>
    );
}

// The two dots that pull an end of the selected message to another lifeline
export function SequenceMessageEnds({
    layout,
    messageId,
    drag,
}: {
    layout: SequenceLayout;
    messageId: string;
    drag: SequenceDrag | null;
}) {
    const message = layout.messages.find((item) => item.id === messageId);
    if (!message || message.self) return null;
    return (["from", "to"] as const).map((end) => {
        const pulled = drag?.kind === "end" && drag.end === end;
        const x = pulled ? drag.x : end === "from" ? message.x1 : message.x2;
        return (
            <div
                key={end}
                data-node-export-exclude
                data-sequence-part={message.id}
                data-sequence-kind="end"
                data-sequence-end={end}
                className="nodrag nopan pointer-events-auto absolute cursor-grab rounded-full border-2 border-current bg-background before:absolute before:-inset-1.5 active:cursor-grabbing"
                style={{
                    left: x - END_DOT_SIZE / 2,
                    top: message.y - END_DOT_SIZE / 2,
                    width: END_DOT_SIZE,
                    height: END_DOT_SIZE,
                }}
            />
        );
    });
}
