"use client";

import Image from "next/image";
import { memo, useEffect, useState, type ComponentProps } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Copy, Trash2 } from "lucide-react";
import {
    Handle,
    NodeResizeControl,
    NodeToolbar,
    Position,
    ResizeControlVariant,
    useUpdateNodeInternals,
    type NodeProps,
} from "@xyflow/react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { getComponentNodeAppearance } from "./component-node-appearance";
import { ComponentNodeContextMenu } from "./component-node-context-menu";
import { COMPONENT_TITLE_MAX_LENGTH } from "./component-node.constants";
import { getComponentIcon } from "./component-node-icons";
import { getComponentConnectionHandles } from "./component-node-handles";
import { getMinimumComponentNodeDimensions } from "./component-node-sizing";
import type { ComponentNode } from "./component-node.types";

const resizePositions = [
    "top-left",
    "top",
    "top-right",
    "right",
    "bottom-right",
    "bottom",
    "bottom-left",
    "left",
] as const satisfies ReadonlyArray<
    NonNullable<ComponentProps<typeof NodeResizeControl>["position"]>
>;

const shapeClasses = {
    rectangle: "rounded-xl",
    circle: "rounded-[50%]",
    none: "rounded-xl",
} as const;

export const ComponentNodeComponent = memo(function ComponentNodeComponent({
    id,
    data,
    selected,
}: NodeProps<ComponentNode>) {
    const updateComponentNode = useDiagramStore((state) => state.updateComponentNode);
    const duplicateComponentNode = useDiagramStore((state) => state.duplicateComponentNode);
    const deleteNode = useDiagramStore((state) => state.deleteNode);
    const beginTransaction = useDiagramStore((state) => state.beginTransaction);
    const selectComponentNode = useDiagramStore((state) => state.selectComponentNode);
    const [, setContextMenuOpen] = useState(false);
    const [editingTitle, setEditingTitle] = useState(false);
    const [titleDraft, setTitleDraft] = useState(data.title);
    const reduceMotion = useReducedMotion();
    const Icon = getComponentIcon(data.icon);
    const appearance = getComponentNodeAppearance(data);
    const vertical = data.layout === "vertical";
    const textOnly = data.layout === "text-only";
    const iconOnly = data.layout === "icon-only";
    const minimumDimensions = getMinimumComponentNodeDimensions(data);
    const connectionHandles = getComponentConnectionHandles(data.shape);
    const updateNodeInternals = useUpdateNodeInternals();

    useEffect(() => {
        updateNodeInternals(id);
    }, [data.shape, id, updateNodeInternals]);

    function commitTitle() {
        const title = titleDraft.trim();
        setEditingTitle(false);
        if (!title || title === data.title) {
            setTitleDraft(data.title);
            return;
        }
        updateComponentNode(id, { ...data, title });
    }

    return (
        <>
            <NodeToolbar isVisible={selected} position={Position.Top} offset={10}>
                <div className="nodrag nopan flex items-center gap-0.5 rounded-lg border bg-background p-1 shadow-sm">
                    <Tooltip>
                        <TooltipTrigger
                            render={
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label="Clone node"
                                    onClick={() => duplicateComponentNode(id)}
                                />
                            }
                        >
                            <Copy />
                        </TooltipTrigger>
                        <TooltipContent>Clone node</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger
                            render={
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label="Delete component"
                                    className="hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => deleteNode(id)}
                                />
                            }
                        >
                            <Trash2 />
                        </TooltipTrigger>
                        <TooltipContent>Delete component</TooltipContent>
                    </Tooltip>
                </div>
            </NodeToolbar>

            <ContextMenu onOpenChange={setContextMenuOpen}>
                <ContextMenuTrigger
                    render={
                        <motion.article
                            aria-label={data.title}
                            data-component-node-id={id}
                            initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.18, ease: "easeOut" }}
                            className={cn(
                                "group/component-node relative flex size-full transition-[box-shadow,border-color] duration-150",
                                shapeClasses[data.shape],
                                vertical &&
                                    "flex-col items-center justify-center gap-2 p-3 text-center",
                                data.layout === "horizontal" &&
                                    "items-center gap-3 px-4 py-3 text-left",
                                textOnly && "items-center justify-center px-4 py-3 text-center",
                                iconOnly && "items-center justify-center p-2",
                                appearance.surfaceClassName,
                            )}
                            style={appearance.surfaceStyle}
                            onContextMenu={(event) => {
                                event.stopPropagation();
                                selectComponentNode(id);
                            }}
                        />
                    }
                >
                    {selected && !data.locked && (
                        <>
                            <span
                                data-node-export-exclude
                                className="pointer-events-none absolute inset-0 z-10 border-2 border-primary"
                            />
                            {resizePositions.map((position) => (
                                <NodeResizeControl
                                    key={position}
                                    position={position}
                                    variant={ResizeControlVariant.Handle}
                                    minWidth={minimumDimensions.width}
                                    minHeight={minimumDimensions.height}
                                    maxWidth={640}
                                    maxHeight={480}
                                    color="var(--primary)"
                                    className="!z-20 !size-3 !rounded-none !border-2 !border-primary !bg-background"
                                    onResizeStart={beginTransaction}
                                />
                            ))}
                        </>
                    )}

                    {connectionHandles.map((handle) => (
                        <Handle
                            key={handle.id}
                            id={handle.id}
                            type="source"
                            position={handle.position}
                            style={handle.style}
                            className={cn(
                                "size-2.5! border-2! border-background! bg-primary! opacity-0 transition-opacity",
                                !selected && "group-hover/component-node:opacity-100",
                                selected && "pointer-events-none! opacity-0!",
                            )}
                        />
                    ))}

                    {!textOnly && (
                        <span
                            data-slot="component-node-icon"
                            className={cn(
                                "flex shrink-0 items-center justify-center rounded-lg",
                                appearance.iconClassName,
                            )}
                            style={appearance.iconStyle}
                            aria-hidden="true"
                        >
                            {data.customIcon ? (
                                <Image
                                    unoptimized
                                    src={data.customIcon.dataUrl}
                                    alt=""
                                    width={48}
                                    height={48}
                                    draggable={false}
                                    className={cn(appearance.iconGlyphClassName, "object-contain")}
                                />
                            ) : (
                                <Icon className={appearance.iconGlyphClassName} strokeWidth={1.9} />
                            )}
                        </span>
                    )}

                    {!iconOnly && (
                        <div className={cn("min-w-0", vertical || textOnly ? "w-full" : "flex-1")}>
                            {editingTitle ? (
                                <Input
                                    autoFocus
                                    value={titleDraft}
                                    maxLength={COMPONENT_TITLE_MAX_LENGTH}
                                    aria-label="Component title"
                                    className="nodrag nopan h-7 bg-background/80 px-1.5 text-center text-sm"
                                    onChange={(event) => setTitleDraft(event.currentTarget.value)}
                                    onBlur={commitTitle}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                            event.preventDefault();
                                            commitTitle();
                                        }
                                        if (event.key === "Escape") {
                                            event.preventDefault();
                                            setTitleDraft(data.title);
                                            setEditingTitle(false);
                                        }
                                    }}
                                />
                            ) : (
                                <Tooltip>
                                    <TooltipTrigger
                                        delay={700}
                                        render={
                                            <p
                                                className={cn(
                                                    "line-clamp-2 leading-snug wrap-break-word select-none",
                                                    appearance.textClassName,
                                                )}
                                                style={appearance.textStyle}
                                                onDoubleClick={(event) => {
                                                    if (data.locked) return;
                                                    event.stopPropagation();
                                                    setTitleDraft(data.title);
                                                    setEditingTitle(true);
                                                }}
                                            />
                                        }
                                    >
                                        {data.title}
                                    </TooltipTrigger>
                                    <TooltipContent side="bottom">
                                        Double-click to rename
                                    </TooltipContent>
                                </Tooltip>
                            )}
                        </div>
                    )}
                </ContextMenuTrigger>
                <ComponentNodeContextMenu nodeId={id} locked={data.locked} />
            </ContextMenu>
        </>
    );
});
