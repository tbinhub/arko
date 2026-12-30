"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
    Handle,
    Position,
    useUpdateNodeInternals,
    NodeResizeControl,
    NodeToolbar,
    ResizeControlVariant,
    type NodeProps,
} from "@xyflow/react";
import { cn } from "cn";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { SelectionContextMenu } from "@/features/diagram/components/selection-context-menu";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { getComponentConnectionHandles } from "../component/component-node-handles";
import { ShapeToolbar } from "@/features/diagram/components/floating-toolbar";
import { LockBadge } from "../shared/lock-badge";
import { QuickAddControls } from "../component/quick-add-controls";
import {
    SHAPE_MINIMUM_HEIGHT,
    SHAPE_MINIMUM_WIDTH,
    SHAPE_TEXT_MAX_LENGTH,
    shapeKindDefinitions,
    type ShapeFontSize,
    type ShapeKind,
} from "./shape-node.constants";
import { selectionGlow } from "@/features/diagram/nodes/shared/selection-glow";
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

// The outer contour is closed. A separate arc draws the visible rim of a cylinder.
const outlines: Partial<Record<ShapeKind, string>> = {
    diamond: "M50 1L99 50 50 99 1 50Z",
    hexagon: "M25 2H75L99 50 75 98H25L1 50Z",
};

// At 25% and 75% of an ellipse, the rim is inset by this fraction of its depth.
const quarterInset = 1 - Math.sqrt(0.75);
const frameHandles = getComponentConnectionHandles("rectangle");
function cylinderGeometry(kind: ShapeKind, width: number, height: number) {
    if (kind !== "database" && kind !== "queue") return null;
    const vertical = kind === "database";
    const length = vertical ? height : width;
    const diameter = vertical ? width : height;
    // The cap follows the diameter. Only compress it when the body gets very short.
    const depth = Math.min(diameter * (vertical ? 0.135 : 0.17), length * 0.15);
    const r = (depth / length) * 100;
    const handles = frameHandles.map((handle) => {
        const { position, id, style } = handle;
        const onCap = vertical
            ? position === Position.Top || position === Position.Bottom
            : position === Position.Left || position === Position.Right;
        if (!onCap || id === position) return handle;
        return { ...handle, style: { ...style, [position]: quarterInset * depth } };
    });
    return {
        handles,
        outline: vertical
            ? `M0 ${r}A50 ${r} 0 0 1 100 ${r}V${100 - r}A50 ${r} 0 0 1 0 ${100 - r}Z`
            : `M${r} 0H${100 - r}A${r} 50 0 0 1 ${100 - r} 100H${r}A${r} 50 0 0 1 ${r} 0Z`,
        rim: vertical ? `M0 ${r}A50 ${r} 0 0 0 100 ${r}` : `M${r} 0A${r} 50 0 0 1 ${r} 100`,
        textInset: vertical
            ? { top: 2 * depth + 2, bottom: depth }
            : { left: 2 * depth + 2, right: depth },
    };
}

// Keep text clear of curved rims and pointed corners.
const textInsets: Partial<Record<ShapeKind, string>> = {
    database: "px-3",
    queue: "py-2",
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

function ShapeBody({
    data,
    cylinder,
}: {
    data: ShapeNode["data"];
    cylinder: ReturnType<typeof cylinderGeometry>;
}) {
    const { kind, borderStyle } = data;
    const styles = shapePresetStyles[data.preset];
    const outline = cylinder?.outline ?? outlines[kind];
    const borderWidth = borderStyle === "none" ? 0 : data.borderWidth;
    const fillColor = data.backgroundTransparent
        ? "transparent"
        : (data.backgroundColor ?? undefined);

    if (outline) {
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
                <g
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
                    // Custom colors go in `style` so they win over the preset classes.
                    style={{ fill: fillColor, stroke: data.borderColor ?? undefined }}
                    className={cn(
                        data.backgroundTransparent ? "fill-transparent" : styles.fill,
                        styles.stroke,
                    )}
                >
                    <path d={outline} vectorEffect="non-scaling-stroke" />
                    {cylinder && (
                        <path
                            d={cylinder.rim}
                            style={{ fill: "none" }}
                            vectorEffect="non-scaling-stroke"
                        />
                    )}
                </g>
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
    width,
    height,
}: NodeProps<ShapeNode>) {
    const reduceMotion = useReducedMotion();
    const [editingByUser, setEditing] = useState(false);
    const soleSelection = useDiagramStore((state) => state.selectedNodeIds.length === 1);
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
    const cylinder = useMemo(
        () =>
            cylinderGeometry(
                data.kind,
                width || shapeKindDefinitions[data.kind].width,
                height || shapeKindDefinitions[data.kind].height,
            ),
        [data.kind, width, height],
    );
    const connectionHandles = cylinder?.handles ?? frameHandles;
    const updateNodeInternals = useUpdateNodeInternals();
    useEffect(() => {
        updateNodeInternals(id);
    }, [id, data.kind, updateNodeInternals]);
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
        <>
            <NodeToolbar
                isVisible={selected && soleSelection}
                position={Position.Top}
                offset={data.locked ? 42 : data.kind !== "text" ? 56 : 10}
            >
                <ShapeToolbar id={id} data={data} />
            </NodeToolbar>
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
                                selectionGlow[data.preset],
                                selected && "arko-glow",
                            )}
                            onContextMenu={(event) => {
                                event.stopPropagation();
                                selectNode(id);
                            }}
                            onDoubleClick={() => !data.locked && setEditing(true)}
                        />
                    }
                >
                    <ShapeBody data={data} cylinder={cylinder} />
                    <div
                        ref={textAreaRef}
                        style={cylinder?.textInset}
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
                    {data.kind !== "text" &&
                        connectionHandles.map((handle) => (
                            <Handle
                                key={handle.id}
                                id={handle.id}
                                type="source"
                                position={handle.position}
                                style={handle.style}
                                className={cn(
                                    "pointer-events-auto! size-2.5! border-2! border-background! bg-(--glow)! opacity-0 transition-opacity hover:opacity-100! group-hover/shape-node:opacity-100",
                                    selected && "pointer-events-none! opacity-0!",
                                )}
                            />
                        ))}
                    {data.locked ? <LockBadge /> : null}
                    {selected && !data.locked && data.kind !== "text" && width && height ? (
                        <QuickAddControls id={id} width={width} height={height} />
                    ) : null}
                    {selected &&
                        !data.locked &&
                        resizePositions.map((position) => (
                            <NodeResizeControl
                                key={position}
                                position={position}
                                variant={ResizeControlVariant.Handle}
                                minWidth={SHAPE_MINIMUM_WIDTH}
                                minHeight={SHAPE_MINIMUM_HEIGHT}
                                color="var(--glow)"
                                className="pointer-events-auto! z-20! size-3! rounded-none! border-2! border-(--glow)! bg-background!"
                            />
                        ))}
                </ContextMenuTrigger>
                <SelectionContextMenu groupId={id} locked={data.locked} />
            </ContextMenu>
        </>
    );
});
