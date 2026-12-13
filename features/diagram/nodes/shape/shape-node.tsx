"use client";

import { memo, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Handle, NodeResizeControl, ResizeControlVariant, type NodeProps } from "@xyflow/react";
import { cn } from "cn";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { SelectionContextMenu } from "@/features/diagram/components/selection-context-menu";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { getComponentConnectionHandles } from "../component/component-node-handles";
import {
    SHAPE_MINIMUM_HEIGHT,
    SHAPE_MINIMUM_WIDTH,
    SHAPE_TEXT_MAX_LENGTH,
    shapeKindDefinitions,
    type ShapeFontSize,
    type ShapeKind,
} from "./shape-node.constants";
import { shapePresetStyles } from "./shape-node.colors";
import type { ShapeNode } from "./shape-node.types";

const fontSizeClassNames: Record<ShapeFontSize, string> = {
    sm: "text-xs leading-4",
    md: "text-sm leading-5",
    lg: "text-lg leading-6",
    xl: "text-2xl leading-8",
};

// Matches the leading of each font size, so the clamp knows how many lines fit.
const fontLineHeights: Record<ShapeFontSize, number> = { sm: 16, md: 20, lg: 24, xl: 32 };

const alignClassNames = { left: "text-left", center: "text-center", right: "text-right" } as const;

// Polygons live in a 100x100 box that stretches with the node.
const polygonPoints: Partial<Record<ShapeKind, string>> = {
    diamond: "50,1 99,50 50,99 1,50",
    hexagon: "25,2 75,2 99,50 75,98 25,98 1,50",
};

// Where the text may sit, so it stays inside the outline of the pointed shapes.
const textInsets: Partial<Record<ShapeKind, string>> = {
    ellipse: "px-[12%] py-[8%]",
    diamond: "px-[22%] py-[20%]",
    hexagon: "px-[16%] py-[8%]",
    rectangle: "p-3",
    text: "px-1 py-0.5",
};

const resizePositions = [
    "top-left",
    "top",
    "top-right",
    "right",
    "bottom-right",
    "bottom",
    "bottom-left",
    "left",
] as const;

function ShapeBody({ data }: { data: ShapeNode["data"] }) {
    const { kind, borderStyle } = data;
    const styles = shapePresetStyles[data.preset];
    const points = polygonPoints[kind];
    const borderWidth = borderStyle === "none" ? 0 : data.borderWidth;
    const fillColor = data.backgroundTransparent
        ? "transparent"
        : (data.backgroundColor ?? undefined);

    if (points) {
        return (
            <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className={cn(
                    "pointer-events-none absolute inset-0 size-full overflow-visible",
                    data.shadow && "drop-shadow-md",
                )}
            >
                <polygon
                    points={points}
                    strokeWidth={borderWidth}
                    strokeDasharray={
                        borderStyle === "dashed"
                            ? `${borderWidth * 4} ${borderWidth * 3}`
                            : borderStyle === "dotted"
                              ? `0 ${borderWidth * 2.5}`
                              : undefined
                    }
                    strokeLinecap={borderStyle === "dotted" ? "round" : undefined}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    // Custom colors go in `style` so they win over the preset classes.
                    style={{ fill: fillColor, stroke: data.borderColor ?? undefined }}
                    className={cn(
                        data.backgroundTransparent ? "fill-transparent" : styles.fill,
                        styles.stroke,
                    )}
                />
            </svg>
        );
    }
    if (kind === "text") return null;

    return (
        <div
            aria-hidden="true"
            style={{
                backgroundColor: fillColor,
                borderColor: data.borderColor ?? undefined,
                borderStyle: borderStyle === "none" ? "none" : borderStyle,
                borderWidth,
            }}
            className={cn(
                "pointer-events-none absolute inset-0",
                styles.border,
                !data.backgroundTransparent && styles.background,
                data.shadow && "shadow-md",
                kind === "ellipse" && "rounded-[50%]",
                kind === "rectangle" && "rounded-xl",
            )}
        />
    );
}

export const ShapeNodeComponent = memo(function ShapeNodeComponent({
    id,
    data,
    selected,
}: NodeProps<ShapeNode>) {
    const reduceMotion = useReducedMotion();
    const [editingByUser, setEditing] = useState(false);
    const selectNode = useDiagramStore((state) => state.selectComponentNode);
    const updateShape = useDiagramStore((state) => state.updateShapeNode);
    const editRequested = useDiagramStore((state) => state.shapeEditRequest === id);
    const requestShapeEdit = useDiagramStore((state) => state.requestShapeEdit);
    // A text box placed with the Text tool opens straight away so the user can start typing.
    const editing = editingByUser || editRequested;
    const textAreaRef = useRef<HTMLDivElement>(null);
    const [textAreaHeight, setTextAreaHeight] = useState(0);
    useEffect(() => {
        const element = textAreaRef.current;
        if (!element) return;
        const observer = new ResizeObserver(([entry]) =>
            setTextAreaHeight(entry.contentRect.height),
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, []);
    // Text that does not fit is cut with an ellipsis instead of spilling out of the shape.
    const maxLines = Math.max(1, Math.floor(textAreaHeight / fontLineHeights[data.fontSize]));
    const styles = shapePresetStyles[data.preset];
    const connectionHandles =
        data.kind === "text" ? [] : getComponentConnectionHandles("rectangle");
    const label = shapeKindDefinitions[data.kind].label;
    const textClassName = cn(
        "w-full min-w-0 [overflow-wrap:anywhere] whitespace-pre-wrap",
        fontSizeClassNames[data.fontSize],
        alignClassNames[data.align],
        data.bold && "font-semibold",
        styles.text,
    );

    const textStyle = data.textColor ? { color: data.textColor } : undefined;

    return (
        <ContextMenu>
            <ContextMenuTrigger
                render={
                    <motion.div
                        aria-label={`${label}${data.text ? `: ${data.text}` : ""}`}
                        initial={reduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.16, ease: "easeOut" }}
                        className={cn(
                            "group/shape-node relative size-full rounded-md",
                            selected && "outline-2 outline-offset-2 outline-primary/60",
                        )}
                        onContextMenu={(event) => {
                            event.stopPropagation();
                            selectNode(id);
                        }}
                        onDoubleClick={() => !data.locked && setEditing(true)}
                    />
                }
            >
                <ShapeBody data={data} />
                <div
                    ref={textAreaRef}
                    className={cn("absolute inset-0 flex items-center", textInsets[data.kind])}
                >
                    {editing ? (
                        <textarea
                            autoFocus
                            defaultValue={data.text}
                            maxLength={SHAPE_TEXT_MAX_LENGTH}
                            aria-label={`${label} text`}
                            spellCheck={false}
                            style={textStyle}
                            className={cn(
                                textClassName,
                                "nodrag nopan nowheel pointer-events-auto field-sizing-content max-h-full resize-none bg-transparent outline-none",
                            )}
                            onFocus={(event) => event.currentTarget.select()}
                            onPointerDown={(event) => event.stopPropagation()}
                            onKeyDown={(event) => {
                                event.stopPropagation();
                                if (event.key === "Escape") {
                                    event.currentTarget.value = data.text;
                                    event.currentTarget.blur();
                                }
                            }}
                            onBlur={(event) => {
                                updateShape(id, { text: event.currentTarget.value });
                                setEditing(false);
                                if (editRequested) requestShapeEdit(null);
                            }}
                        />
                    ) : data.text ? (
                        <p
                            className={cn(textClassName, "overflow-hidden")}
                            style={{
                                ...textStyle,
                                display: "-webkit-box",
                                WebkitBoxOrient: "vertical",
                                WebkitLineClamp: maxLines,
                            }}
                        >
                            {data.text}
                        </p>
                    ) : data.kind === "text" ? (
                        <p className={cn(textClassName, "text-muted-foreground")}>Content</p>
                    ) : null}
                </div>
                {connectionHandles.map((handle) => (
                    <Handle
                        key={handle.id}
                        id={handle.id}
                        type="source"
                        position={handle.position}
                        style={handle.style}
                        className={cn(
                            "pointer-events-auto! size-2.5! border-2! border-background! bg-primary! opacity-0 transition-opacity hover:opacity-100! group-hover/shape-node:opacity-100",
                            selected && "pointer-events-none! opacity-0!",
                        )}
                    />
                ))}
                {selected &&
                    !data.locked &&
                    resizePositions.map((position) => (
                        <NodeResizeControl
                            key={position}
                            position={position}
                            variant={ResizeControlVariant.Handle}
                            minWidth={SHAPE_MINIMUM_WIDTH}
                            minHeight={SHAPE_MINIMUM_HEIGHT}
                            color="var(--primary)"
                            className="pointer-events-auto! z-20! size-3! rounded-none! border-2! border-primary! bg-background!"
                        />
                    ))}
            </ContextMenuTrigger>
            <SelectionContextMenu groupId={id} locked={data.locked} />
        </ContextMenu>
    );
});
