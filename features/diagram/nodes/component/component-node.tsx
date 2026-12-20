"use client";

import Image from "next/image";
import { memo, useEffect, useRef, useState, type ComponentProps } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Copy, Database, Minus, Plus, Trash2 } from "lucide-react";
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
import { getComponentConnectionHandles, getTableConnectionHandles } from "./component-node-handles";
import { getMinimumComponentNodeDimensions } from "./component-node-sizing";
import type { ComponentNode } from "./component-node.types";
import { CollapsedColumnHandles, TableColumns } from "../erd/table-columns";
import { ClassMembers } from "../uml/class-members";
import { classStereotype, classTitle } from "../uml/class-model";
import { ClassTypePicker } from "../uml/class-type-picker";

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
    height,
    selected,
}: NodeProps<ComponentNode>) {
    const updateComponentNode = useDiagramStore((state) => state.updateComponentNode);
    const duplicateComponentNode = useDiagramStore((state) => state.duplicateComponentNode);
    const deleteNode = useDiagramStore((state) => state.deleteNode);
    const beginTransaction = useDiagramStore((state) => state.beginTransaction);
    const selectComponentNode = useDiagramStore((state) => state.selectComponentNode);
    const [, setContextMenuOpen] = useState(false);
    const [editingTitle, setEditingTitle] = useState(false);
    const frameRef = useRef<HTMLElement>(null);
    const [titleDraft, setTitleDraft] = useState(data.title);
    const reduceMotion = useReducedMotion();
    const Icon = getComponentIcon(data.icon);
    const appearance = getComponentNodeAppearance(data);
    const vertical = data.layout === "vertical";
    const textOnly = data.layout === "text-only";
    const iconOnly = data.layout === "icon-only";
    const minimumDimensions = getMinimumComponentNodeDimensions(data);
    // Classes and tables share one frame: a header with a collapse button, then their rows.
    const structure = data.umlClass ?? data.dbTable;
    const collapsed = structure?.collapsedFromHeight !== undefined;
    const kind = data.umlClass?.kind;
    const stereotype = classStereotype(kind, data.umlClass?.stereotype);
    const connectionHandles = data.dbTable
        ? getTableConnectionHandles(collapsed)
        : getComponentConnectionHandles(data.shape);
    const updateNodeInternals = useUpdateNodeInternals();
    const borderWidth = Number(appearance.surfaceStyle.borderWidth) || 0;
    // Column handles move with their rows: measure again when columns are added, removed or reordered.
    const columnOrder = data.dbTable?.columns.map((column) => column.id).join(" ");

    useEffect(() => {
        updateNodeInternals(id);
    }, [
        data.shape,
        collapsed,
        data.appearance.borderStyle,
        data.appearance.borderWidth,
        columnOrder,
        id,
        updateNodeInternals,
    ]);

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
                            ref={frameRef}
                            aria-label={data.title}
                            data-component-node-id={id}
                            // React Flow measures handles during mount, before the entrance animation ends.
                            initial={reduceMotion ? false : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.18, ease: "easeOut" }}
                            className={cn(
                                "group/component-node relative flex size-full transition-[box-shadow,border-color] duration-150",
                                shapeClasses[data.shape],
                                structure && "flex-col",
                                !structure &&
                                    vertical &&
                                    "flex-col items-center justify-center gap-2 p-3 text-center",
                                data.layout === "horizontal" &&
                                    "items-center gap-3 px-4 py-3 text-left",
                                textOnly && "items-center justify-center px-4 py-3 text-center",
                                iconOnly && "items-center justify-center p-0.5",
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
                            {resizePositions
                                .filter(
                                    (position) =>
                                        !collapsed || position === "left" || position === "right",
                                )
                                .map((position) => (
                                    <NodeResizeControl
                                        key={position}
                                        position={position}
                                        variant={ResizeControlVariant.Handle}
                                        minWidth={minimumDimensions.width}
                                        minHeight={minimumDimensions.height}
                                        maxWidth={640}
                                        maxHeight={structure ? undefined : 480}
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
                            style={{
                                ...handle.style,
                                [handle.position]: -Number(appearance.surfaceStyle.borderWidth),
                            }}
                            className={cn(
                                "z-1 size-2.5! border-2! border-background! bg-primary! opacity-0 transition-opacity",
                                !selected && "group-hover/component-node:opacity-100",
                                selected && "pointer-events-none! opacity-0!",
                            )}
                        />
                    ))}

                    {!structure && !textOnly && (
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
                                <Icon
                                    className={appearance.iconGlyphClassName}
                                    strokeWidth={iconOnly ? 1.1 : 1.9}
                                />
                            )}
                        </span>
                    )}

                    {!iconOnly && (
                        <div
                            className={cn(
                                "min-w-0",
                                vertical || textOnly ? "w-full" : "flex-1",
                                structure &&
                                    "relative grid shrink-0 content-center items-center bg-current/5 px-10 text-center",
                                structure &&
                                    (collapsed
                                        ? "h-full rounded-[inherit]"
                                        : stereotype
                                          ? "h-17 rounded-t-[inherit]"
                                          : "h-12 rounded-t-[inherit]"),
                            )}
                        >
                            {structure && !data.locked && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon-xs"
                                    data-node-export-exclude
                                    aria-expanded={!collapsed}
                                    aria-label={
                                        (collapsed ? "Expand " : "Collapse ") +
                                        (data.dbTable ? "table" : "class")
                                    }
                                    className="nodrag nopan absolute left-3 size-5 rounded-sm border-current/30 bg-transparent shadow-none"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        const collapsedFromHeight = collapsed
                                            ? undefined
                                            : (height ?? minimumDimensions.height);
                                        if (data.umlClass) {
                                            updateComponentNode(id, {
                                                ...data,
                                                umlClass: { ...data.umlClass, collapsedFromHeight },
                                            });
                                        } else if (data.dbTable) {
                                            updateComponentNode(id, {
                                                ...data,
                                                dbTable: { ...data.dbTable, collapsedFromHeight },
                                            });
                                        }
                                    }}
                                >
                                    {collapsed ? <Plus /> : <Minus />}
                                </Button>
                            )}
                            {data.dbTable && (
                                <Database
                                    aria-hidden="true"
                                    className="absolute right-3.5 size-4 opacity-55"
                                />
                            )}
                            {data.umlClass && selected && !data.locked && (
                                <ClassTypePicker
                                    data={data.umlClass}
                                    onChange={(umlClass) =>
                                        updateComponentNode(id, { ...data, umlClass })
                                    }
                                />
                            )}
                            {stereotype && (
                                <span
                                    title={stereotype ?? undefined}
                                    className="max-w-full truncate text-xs font-medium opacity-75"
                                >
                                    {stereotype}
                                </span>
                            )}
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
                                        {classTitle(data.title, data.umlClass)}
                                    </TooltipTrigger>
                                    <TooltipContent side="bottom">
                                        Double-click to rename
                                    </TooltipContent>
                                </Tooltip>
                            )}
                        </div>
                    )}
                    {data.dbTable && collapsed && (
                        <CollapsedColumnHandles table={data.dbTable} borderWidth={borderWidth} />
                    )}
                    {data.dbTable && !collapsed && (
                        <TableColumns
                            anchor={frameRef}
                            nodeId={id}
                            table={data.dbTable}
                            borderWidth={borderWidth}
                            editable={selected && !data.locked}
                            onChange={(dbTable) => updateComponentNode(id, { ...data, dbTable })}
                        />
                    )}
                    {data.umlClass && !collapsed && (
                        <ClassMembers
                            anchor={frameRef}
                            members={data.umlClass}
                            editable={selected && !data.locked}
                            onChange={(umlClass) => updateComponentNode(id, { ...data, umlClass })}
                        />
                    )}
                </ContextMenuTrigger>
                <ComponentNodeContextMenu nodeId={id} locked={data.locked} />
            </ContextMenu>
        </>
    );
});
