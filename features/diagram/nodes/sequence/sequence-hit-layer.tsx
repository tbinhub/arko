import { cn } from "cn";
import { FRAGMENT_TAG_HEIGHT, SELF_MESSAGE_HEIGHT, type SequenceLayout } from "./sequence-layout";

export type SequencePartKind =
    "lifeline" | "fragment" | "else" | "message" | "note" | "participant" | "end";

function Part({
    id,
    kind,
    className,
    left,
    top,
    width,
    height,
}: {
    id: string;
    kind: SequencePartKind;
    className: string;
    left: number;
    top: number;
    width: number;
    height: number;
}) {
    return (
        <div
            data-node-export-exclude
            data-sequence-part={id}
            data-sequence-kind={kind}
            className={cn("nodrag nopan pointer-events-auto absolute", className)}
            style={{ left, top, width, height }}
        />
    );
}

// Invisible areas over the drawing that say which part is under the pointer
export function SequenceHitLayer({ layout }: { layout: SequenceLayout }) {
    return (
        <>
            {layout.columns.map((column) => (
                <Part
                    key={column.id}
                    id={column.id}
                    kind="lifeline"
                    className="cursor-crosshair"
                    left={column.x - 10}
                    top={layout.lifelineTop}
                    width={20}
                    height={layout.lifelineBottom - layout.lifelineTop}
                />
            ))}
            {layout.fragments.map((box) => (
                <Part
                    key={box.id}
                    id={box.id}
                    kind="fragment"
                    className="cursor-grab active:cursor-grabbing"
                    left={box.left}
                    top={box.top}
                    width={box.width}
                    height={FRAGMENT_TAG_HEIGHT}
                />
            ))}
            {layout.fragments.flatMap((box) =>
                box.sections.map((section) => (
                    <Part
                        key={section.id}
                        id={section.id}
                        kind="else"
                        className="cursor-pointer"
                        left={box.left}
                        top={section.y}
                        width={box.width}
                        height={24}
                    />
                )),
            )}
            {layout.messages.map((message) => {
                const left = Math.min(message.x1, message.x2);
                return message.self ? (
                    <Part
                        key={message.id}
                        id={message.id}
                        kind="message"
                        className="cursor-grab active:cursor-grabbing"
                        left={message.x1}
                        top={message.y - 4}
                        width={message.labelLeft + message.labelWidth - message.x1}
                        height={SELF_MESSAGE_HEIGHT + 8}
                    />
                ) : (
                    <Part
                        key={message.id}
                        id={message.id}
                        kind="message"
                        className="cursor-grab active:cursor-grabbing"
                        left={left}
                        top={message.y - 24}
                        width={Math.abs(message.x2 - message.x1)}
                        height={32}
                    />
                );
            })}
            {layout.notes.map((note) => (
                <Part
                    key={note.id}
                    id={note.id}
                    kind="note"
                    className="cursor-grab active:cursor-grabbing"
                    left={note.left}
                    top={note.top}
                    width={note.width}
                    height={note.height}
                />
            ))}
            {layout.columns.map((column) => (
                <Part
                    key={column.id}
                    id={column.id}
                    kind="participant"
                    className="cursor-grab active:cursor-grabbing"
                    left={column.left}
                    top={column.top}
                    width={column.width}
                    height={column.height}
                />
            ))}
        </>
    );
}
