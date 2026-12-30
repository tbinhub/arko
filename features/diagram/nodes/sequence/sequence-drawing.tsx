import { createElement } from "react";
import { LockKeyhole } from "lucide-react";
import { cn } from "cn";
import { getComponentIcon } from "@/features/diagram/nodes/component/component-node-icons";
import { shapePresetStyles } from "@/features/diagram/nodes/shape/shape-node.colors";
import {
    ACTIVATION_WIDTH,
    DATABASE_CAP,
    FRAGMENT_TAG_HEIGHT,
    SELF_MESSAGE_HEIGHT,
    SELF_MESSAGE_WIDTH,
    type SequenceLayout,
} from "./sequence-layout";
import { selectionGlow } from "@/features/diagram/nodes/shared/selection-glow";
import { sequencePalette } from "./sequence-palette";
import type { SequenceNodeData, SequenceParticipant } from "./sequence-model";

const glowStrokes = [
    { width: 14, opacity: 0.07 },
    { width: 9, opacity: 0.1 },
    { width: 5, opacity: 0.18 },
];

// A filled head for a call and an open head for an async message or a reply
export function ArrowHead({
    x,
    y,
    direction,
    open,
}: {
    x: number;
    y: number;
    direction: 1 | -1;
    open: boolean;
}) {
    const back = x - direction * 9;
    return (
        <path
            d={`M${back} ${y - 5}L${x} ${y}L${back} ${y + 5}${open ? "" : "Z"}`}
            fill={open ? "none" : "currentColor"}
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinejoin="round"
            strokeLinecap="round"
        />
    );
}

// Outline of the shapes a plain box cannot draw followed by the open end of the cylinder
function outlinePaths(shape: SequenceParticipant["shape"], width: number, height: number) {
    const [right, bottom, midX, midY] = [width - 0.5, height - 0.5, width / 2, height / 2];
    if (shape === "database") {
        const cap = DATABASE_CAP;
        const arc = `A${midX - 0.5} ${cap - 0.5} 0 0`;
        return [
            `M.5 ${cap}${arc} 1 ${right} ${cap}V${height - cap}${arc} 1 .5 ${height - cap}Z`,
            `M.5 ${cap}${arc} 1 ${right} ${cap}${arc} 1 .5 ${cap}Z`,
        ];
    }
    if (shape === "queue") {
        const cap = 10;
        const arc = `A${cap - 0.5} ${midY - 0.5} 0 0`;
        return [
            `M${cap} .5H${width - cap}${arc} 1 ${width - cap} ${bottom}H${cap}${arc} 1 ${cap} .5Z`,
            `M${cap} .5${arc} 1 ${cap} ${bottom}${arc} 1 ${cap} .5Z`,
        ];
    }
    return null;
}

export function ParticipantBox({
    participant,
    left,
    top,
    width,
    height,
    palette,
    className,
    hideLabel,
}: {
    participant: SequenceParticipant;
    left: number;
    top: number;
    width: number;
    height: number;
    // The color of the block for a participant that has none of its own
    palette: SequenceNodeData["preset"];
    className?: string;
    hideLabel?: boolean;
}) {
    const preset = participant.preset === "default" ? palette : participant.preset;
    const styles = shapePresetStyles[preset];
    const { icon, shape } = participant;
    const paths = outlinePaths(shape, width, height);
    const glyph = icon ? createElement(getComponentIcon(icon), { className: "size-9" }) : null;
    const name = (
        <span className={cn("relative truncate text-sm font-medium", hideLabel && "opacity-0")}>
            {participant.label}
        </span>
    );
    if (shape === "actor") {
        return (
            <div
                data-shape={shape}
                className={cn(
                    "pointer-events-none absolute flex flex-col items-center justify-end gap-1 rounded-lg",
                    styles.text,
                    className,
                )}
                style={{ left, top, width, height }}
            >
                {glyph ?? (
                    <svg
                        width={32}
                        height={44}
                        viewBox="0 0 32 44"
                        className="shrink-0 fill-none stroke-current stroke-[1.8] [stroke-linecap:round]"
                    >
                        <circle cx="16" cy="9" r="7.5" />
                        <path d="M16 17v13M4 22h24M16 30 7 42M16 30l9 12" />
                    </svg>
                )}
                {name}
            </div>
        );
    }
    return (
        <div
            data-shape={shape}
            className={cn(
                "pointer-events-none absolute flex items-center justify-center gap-2 rounded-lg px-3",
                !paths && cn("border", styles.background, styles.border),
                styles.text,
                className,
            )}
            style={{
                left,
                top,
                width,
                height,
                // The name sits on the body of a cylinder and not on its cap
                paddingTop: shape === "database" ? DATABASE_CAP * 1.5 : undefined,
                paddingLeft: shape === "queue" ? 20 : undefined,
            }}
        >
            {paths ? (
                // Colors sit on the root since copied images drop the classes further in
                <svg
                    width={width}
                    height={height}
                    className={cn("absolute inset-0", styles.fill, styles.stroke)}
                >
                    {paths.map((path, index) => (
                        // A light shade on the open end gives the cylinder its depth
                        <path
                            key={path}
                            d={path}
                            style={index ? { fill: "currentColor", fillOpacity: 0.07 } : undefined}
                        />
                    ))}
                </svg>
            ) : null}
            {icon
                ? createElement(getComponentIcon(icon), { className: "relative size-5 shrink-0" })
                : null}
            {name}
        </div>
    );
}

// Draws the whole sequence from its layout and holds no state of its own
export function SequenceDrawing({
    data,
    layout,
    selectedPartIds = [],
    editingPartId,
    draggedPartIds,
    selected,
}: {
    data: SequenceNodeData;
    layout: SequenceLayout;
    selectedPartIds?: readonly string[];
    editingPartId?: string | null;
    draggedPartIds?: readonly string[];
    selected?: boolean;
}) {
    const { frame: colors, line } = sequencePalette(data.preset);
    const picked = (id: string) => selectedPartIds.includes(id);
    const faded = (id: string) => draggedPartIds?.includes(id) && "opacity-40";
    const textClassName = "pointer-events-none absolute truncate text-xs leading-4";
    return (
        <div
            className={cn(
                "absolute inset-0 rounded-2xl border-2 border-dashed transition-colors",
                colors.fill,
                colors.border,
                selected && colors.ring,
            )}
            aria-hidden="true"
        >
            {/* The name sits above the frame the way the name of a group does */}
            <span
                data-sequence-title
                className={cn(
                    "nopan absolute -top-9 left-1 max-w-[calc(100%-0.5rem)] truncate rounded-md px-2.5 py-1 font-mono text-[15px] leading-none whitespace-nowrap",
                    colors.label,
                    selected && colors.ring,
                    editingPartId === "title" && "opacity-0",
                )}
            >
                {data.locked ? <LockKeyhole className="mr-1.5 mb-0.5 inline size-3.5" /> : null}
                {data.title}
            </span>
            {/* The border takes two pixels so the drawing starts two pixels back */}
            <div
                className={cn("absolute -top-0.5 -left-0.5", selectionGlow[data.preset])}
                style={{ width: layout.width, height: layout.height }}
            >
                {/* Boxes and lines are plain elements since copied images lose the classes inside svg */}
                {layout.fragments.map((box) => (
                    <div
                        key={box.id}
                        className={cn(
                            "pointer-events-none absolute rounded-md border bg-muted/25",
                            line,
                            picked(box.id) ? "arko-glow border-current" : "border-current/35",
                        )}
                        style={{
                            left: box.left,
                            top: box.top,
                            width: box.width,
                            height: box.height,
                        }}
                    />
                ))}
                {layout.fragments.flatMap((box) =>
                    box.sections.map((section) => (
                        <div
                            key={section.id}
                            className={cn(
                                "pointer-events-none absolute border-t border-dashed",
                                line,
                                picked(section.id)
                                    ? "arko-glow border-current"
                                    : "border-current/35",
                            )}
                            style={{ left: box.left, top: section.y, width: box.width }}
                        />
                    )),
                )}
                {layout.columns.map((column) => (
                    <div
                        key={column.id}
                        className={cn(
                            "pointer-events-none absolute border-l border-dashed border-current/40",
                            line,
                        )}
                        style={{
                            left: column.x - 0.5,
                            top: layout.lifelineTop,
                            height: layout.lifelineBottom - layout.lifelineTop,
                        }}
                    />
                ))}
                {layout.activations.map((bar, index) => (
                    <div
                        key={index}
                        className={cn(
                            "pointer-events-none absolute rounded-xs border border-current/50 bg-background",
                            line,
                        )}
                        style={{
                            left: bar.x,
                            top: bar.top,
                            width: ACTIVATION_WIDTH,
                            height: bar.bottom - bar.top,
                        }}
                    />
                ))}
                <svg
                    width={layout.width}
                    height={layout.height}
                    className={cn("pointer-events-none absolute inset-0", line)}
                >
                    {layout.messages.map((message) => {
                        const direction = message.self || message.x2 < message.x1 ? -1 : 1;
                        const { x1, x2, y } = message;
                        const bend = x1 + SELF_MESSAGE_WIDTH;
                        return (
                            <g key={message.id} className={cn(faded(message.id))}>
                                {/* Soft wide strokes make a glow that every browser and copy keeps */}
                                {picked(message.id)
                                    ? glowStrokes.map((glow) => (
                                          <path
                                              key={glow.width}
                                              d={
                                                  message.self
                                                      ? `M${x1} ${y}H${bend}V${y + SELF_MESSAGE_HEIGHT}H${x2}`
                                                      : `M${x1} ${y}H${x2}`
                                              }
                                              fill="none"
                                              stroke="currentColor"
                                              strokeWidth={glow.width}
                                              strokeOpacity={glow.opacity}
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                          />
                                      ))
                                    : null}
                                <path
                                    d={
                                        message.self
                                            ? `M${x1} ${y}H${bend}V${y + SELF_MESSAGE_HEIGHT}H${x2}`
                                            : `M${x1} ${y}H${x2 - direction * 1.5}`
                                    }
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={picked(message.id) ? 2 : 1.5}
                                    strokeLinejoin="round"
                                    strokeDasharray={message.kind === "reply" ? "6 4" : undefined}
                                />
                                <ArrowHead
                                    x={x2}
                                    y={message.self ? y + SELF_MESSAGE_HEIGHT : y}
                                    direction={direction}
                                    open={message.kind !== "sync"}
                                />
                            </g>
                        );
                    })}
                </svg>
                {data.participants.map((participant, index) => (
                    <ParticipantBox
                        key={participant.id}
                        participant={participant}
                        left={layout.columns[index].left}
                        top={layout.columns[index].top}
                        width={layout.columns[index].width}
                        height={layout.columns[index].height}
                        palette={data.preset}
                        className={cn(
                            selectionGlow[
                                participant.preset === "default" ? data.preset : participant.preset
                            ],
                            picked(participant.id) && "arko-glow",
                            faded(participant.id),
                        )}
                        hideLabel={editingPartId === participant.id}
                    />
                ))}
                {layout.fragments.map((box) => (
                    <div key={box.id} className={cn(faded(box.id))}>
                        <span
                            className={cn(
                                "pointer-events-none absolute flex items-center rounded-tl-md rounded-br-md px-2 text-[11px] font-semibold",
                                colors.label,
                            )}
                            style={{ left: box.left, top: box.top, height: FRAGMENT_TAG_HEIGHT }}
                        >
                            {box.kind}
                        </span>
                        {box.label && editingPartId !== box.id ? (
                            <span
                                className={cn(textClassName, "px-1 text-muted-foreground")}
                                style={{
                                    left: box.left + box.kind.length * 7 + 28,
                                    top: box.top + 4,
                                    maxWidth: box.width - box.kind.length * 7 - 36,
                                }}
                            >
                                [{box.label}]
                            </span>
                        ) : null}
                        {box.sections.map((section) =>
                            section.label && editingPartId !== section.id ? (
                                <span
                                    key={section.id}
                                    className={cn(textClassName, "px-1 text-muted-foreground")}
                                    style={{
                                        left: box.left + 10,
                                        top: section.y + 5,
                                        maxWidth: box.width - 20,
                                    }}
                                >
                                    [{section.label}]
                                </span>
                            ) : null,
                        )}
                    </div>
                ))}
                {layout.notes.map((note) => (
                    <div
                        key={note.id}
                        className={cn(
                            "pointer-events-none absolute flex items-center justify-center rounded-md border border-amber-300 bg-amber-50 px-2.5 text-center text-xs leading-[18px] whitespace-pre-wrap text-amber-950 [overflow-wrap:anywhere] dark:border-amber-800 dark:bg-amber-950 dark:text-amber-50",
                            picked(note.id) && "arko-glow [--glow:var(--color-amber-500)]",
                            faded(note.id),
                        )}
                        style={{
                            left: note.left,
                            top: note.top,
                            width: note.width,
                            height: note.height,
                        }}
                    >
                        {editingPartId === note.id ? null : note.text}
                    </div>
                ))}
                {layout.messages.map((message) =>
                    editingPartId === message.id ? null : (
                        <span
                            key={message.id}
                            className={cn(
                                textClassName,
                                message.self ? "text-left" : "text-center",
                                faded(message.id),
                            )}
                            style={{
                                left: message.labelLeft,
                                top: message.labelTop,
                                width: message.labelWidth,
                            }}
                        >
                            {/* A light backing keeps a lifeline from running through the text */}
                            {data.numbered || message.label ? (
                                <span className="px-1">
                                    {data.numbered ? (
                                        <span className="mr-1.5 text-muted-foreground">
                                            {message.number}.
                                        </span>
                                    ) : null}
                                    {message.label}
                                </span>
                            ) : null}
                        </span>
                    ),
                )}
            </div>
        </div>
    );
}
