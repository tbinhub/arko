import { Textarea } from "@/components/ui/textarea";
import { InlineRowInput, type InlineRowEnd } from "../shared/inline-row-input";
import type { SequenceLayout } from "./sequence-layout";
import {
    SEQUENCE_LABEL_MAX_LENGTH,
    SEQUENCE_NOTE_MAX_LENGTH,
    SEQUENCE_PARTICIPANT_MAX_LENGTH,
    SEQUENCE_TITLE_MAX_LENGTH,
    type SequenceNodeData,
} from "./sequence-model";

// The title is edited under this id since it is no part of the steps
export const TITLE_PART_ID = "title";

type Field = {
    kind: "line" | "area";
    name: string;
    value: string;
    maxLength: number;
    left: number;
    top: number;
    width: number;
    height?: number;
};

// Where the input of one part sits and what it starts with
function fieldFor(data: SequenceNodeData, layout: SequenceLayout, id: string): Field | null {
    const line = (
        name: string,
        value: string,
        maxLength: number,
        center: number,
        top: number,
        width: number,
    ): Field => {
        const wide = Math.max(160, width);
        return {
            kind: "line",
            name,
            value,
            maxLength,
            left: Math.max(0, Math.min(center - wide / 2, layout.width - wide)),
            top,
            width: wide,
        };
    };
    if (id === TITLE_PART_ID) {
        return {
            kind: "line",
            name: "Title",
            value: data.title,
            maxLength: SEQUENCE_TITLE_MAX_LENGTH,
            left: 4,
            top: -38,
            width: 200,
        };
    }
    const column = layout.columns.find((item) => item.id === id);
    const participant = data.participants.find((item) => item.id === id);
    if (column && participant) {
        return line(
            "Participant name",
            participant.label,
            SEQUENCE_PARTICIPANT_MAX_LENGTH,
            column.x,
            // The name of an actor sits under its figure
            participant.shape === "actor"
                ? column.top + column.height - 24
                : column.top + (column.height - 28) / 2,
            column.width,
        );
    }
    const message = layout.messages.find((item) => item.id === id);
    if (message) {
        const width = Math.max(160, message.labelWidth);
        const center = message.self
            ? message.labelLeft + width / 2
            : message.labelLeft + message.labelWidth / 2;
        return line(
            "Message label",
            message.label,
            SEQUENCE_LABEL_MAX_LENGTH,
            center,
            message.labelTop - 6,
            width,
        );
    }
    const note = layout.notes.find((item) => item.id === id);
    if (note) {
        return {
            kind: "area",
            name: "Note text",
            value: note.text,
            maxLength: SEQUENCE_NOTE_MAX_LENGTH,
            left: note.left,
            top: note.top,
            width: note.width,
            height: note.height,
        };
    }
    for (const box of layout.fragments) {
        const section = box.sections.find((item) => item.id === id);
        if (box.id !== id && !section) continue;
        const left = section ? box.left + 10 : box.left + box.kind.length * 7 + 28;
        return line(
            "Condition",
            section ? section.label : box.label,
            SEQUENCE_LABEL_MAX_LENGTH,
            left + 80,
            section ? section.y + 2 : box.top,
            160,
        );
    }
    return null;
}

export function SequenceEditor({
    data,
    layout,
    partId,
    onEnd,
}: {
    data: SequenceNodeData;
    layout: SequenceLayout;
    partId: string;
    onEnd: (end: InlineRowEnd, value: string) => void;
}) {
    const field = fieldFor(data, layout, partId);
    if (!field) return null;
    return (
        <div
            data-node-export-exclude
            className="nodrag nopan absolute z-20 rounded-md bg-background"
            style={{ left: field.left, top: field.top, width: field.width, height: field.height }}
            onClick={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
        >
            {field.kind === "line" ? (
                <InlineRowInput
                    key={partId}
                    label={field.name}
                    defaultValue={field.value}
                    maxLength={field.maxLength}
                    className="text-center font-sans"
                    onEnd={onEnd}
                />
            ) : (
                <Textarea
                    key={partId}
                    autoFocus
                    aria-label={field.name}
                    defaultValue={field.value}
                    maxLength={field.maxLength}
                    className="nowheel size-full min-h-0 resize-none bg-background text-center text-xs"
                    onFocus={(event) => event.currentTarget.select()}
                    onBlur={(event) => {
                        if (event.currentTarget.dataset.handled) return;
                        onEnd("blur", event.currentTarget.value);
                    }}
                    onKeyDown={(event) => {
                        event.stopPropagation();
                        if (event.nativeEvent.isComposing) return;
                        const escape = event.key === "Escape";
                        if (!escape && (event.key !== "Enter" || event.shiftKey)) return;
                        event.preventDefault();
                        event.currentTarget.dataset.handled = "true";
                        onEnd(escape ? "escape" : "enter", event.currentTarget.value);
                    }}
                />
            )}
        </div>
    );
}
