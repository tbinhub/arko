"use client";

import { createElement, memo, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Handle, NodeResizeControl, ResizeControlVariant, type NodeProps } from "@xyflow/react";
import { cn } from "cn";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { SelectionContextMenu } from "@/features/diagram/components/selection-context-menu";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { getComponentConnectionHandles } from "../component/component-node-handles";
import { type ComponentIconName } from "../component/component-icon-names";
import { getComponentIcon } from "../component/component-node-icons";
import { selectionGlow } from "@/features/diagram/nodes/shared/selection-glow";
import { groupColorStyles } from "./group-node.colors";
import type { GroupNode } from "./group-node.types";

// The whole group body grabs the pointer, so dragging anywhere inside moves the group.
const edgeClassName = "pointer-events-auto absolute";

function GroupTitle({
    title,
    icon,
    locked,
    selected,
    className,
    ringClassName,
    onRename,
}: {
    title: string;
    icon: ComponentIconName | null;
    locked: boolean;
    selected: boolean;
    className: string;
    ringClassName: string;
    onRename: (title: string) => void;
}) {
    const [editing, setEditing] = useState(false);
    const labelClassName = cn(
        "nopan absolute -top-9 left-1 max-w-[calc(100%-0.5rem)] rounded-md px-2.5 py-1 font-mono text-[15px] leading-none",
        className,
        selected && ringClassName,
    );

    if (editing) {
        return (
            <input
                autoFocus
                defaultValue={title}
                maxLength={80}
                aria-label="Group name"
                spellCheck={false}
                className={cn(
                    labelClassName,
                    "nodrag pointer-events-auto w-48 outline-2 outline-(--glow)",
                )}
                onFocus={(event) => event.currentTarget.select()}
                onPointerDown={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                    event.stopPropagation();
                    if (event.key === "Enter") event.currentTarget.blur();
                    if (event.key === "Escape") {
                        event.currentTarget.value = title;
                        event.currentTarget.blur();
                    }
                }}
                onBlur={(event) => {
                    onRename(event.currentTarget.value);
                    setEditing(false);
                }}
            />
        );
    }

    return (
        <span
            // The icon leaves the height of the chip as it was
            className={cn(labelClassName, "pointer-events-auto flex items-center gap-1.5")}
            onDoubleClick={() => !locked && setEditing(true)}
        >
            {locked ? <LockKeyhole className="size-3.5 shrink-0" /> : null}
            {icon
                ? createElement(getComponentIcon(icon), { className: "-my-0.5 size-4.5 shrink-0" })
                : null}
            <span className="truncate">{title}</span>
        </span>
    );
}

const groupMinimumSize = 96;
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

export const GroupNodeComponent = memo(function GroupNodeComponent({
    id,
    data,
    selected,
}: NodeProps<GroupNode>) {
    const reduceMotion = useReducedMotion();
    const selectNode = useDiagramStore((state) => state.selectComponentNode);
    const renameGroup = useDiagramStore((state) => state.renameGroup);
    const colors = groupColorStyles[data.color];
    const beginGroupResize = useDiagramStore((state) => state.beginGroupResize);
    const connectionHandles = getComponentConnectionHandles("rectangle");

    return (
        <ContextMenu>
            <ContextMenuTrigger
                render={
                    <motion.section
                        aria-label={data.title}
                        initial={reduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.16, ease: "easeOut" }}
                        className={cn(
                            "group/group-node relative size-full rounded-2xl border-2 border-dashed transition-colors",
                            !data.transparent && colors.fill,
                            colors.border,
                            selectionGlow[data.color],
                            selected && colors.ring,
                        )}
                        onContextMenu={(event) => {
                            event.stopPropagation();
                            selectNode(id);
                        }}
                    />
                }
            >
                <span className={cn(edgeClassName, "inset-x-0 -top-2 h-4")} />
                <span className={cn(edgeClassName, "inset-x-0 -bottom-2 h-4")} />
                <span className={cn(edgeClassName, "inset-y-0 -left-2 w-4")} />
                <span className={cn(edgeClassName, "inset-y-0 -right-2 w-4")} />
                {connectionHandles.map((handle) => (
                    <Handle
                        key={handle.id}
                        id={handle.id}
                        type="source"
                        position={handle.position}
                        style={handle.style}
                        className={cn(
                            "pointer-events-auto! size-2.5! border-2! border-background! bg-(--glow)! opacity-0 transition-opacity hover:opacity-100! group-hover/group-node:opacity-100",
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
                            minWidth={groupMinimumSize}
                            minHeight={groupMinimumSize}
                            color="var(--glow)"
                            className="pointer-events-auto! z-20! size-3! rounded-none! border-2! border-(--glow)! bg-background!"
                            onResizeStart={() => beginGroupResize(id)}
                        />
                    ))}
                <GroupTitle
                    title={data.title}
                    icon={data.icon}
                    locked={data.locked}
                    selected={selected}
                    className={colors.label}
                    ringClassName={colors.ring}
                    onRename={(title) => renameGroup(id, title)}
                />
            </ContextMenuTrigger>
            <SelectionContextMenu groupId={id} locked={data.locked} />
        </ContextMenu>
    );
});
