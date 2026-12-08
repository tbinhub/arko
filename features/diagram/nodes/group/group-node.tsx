"use client";

import { memo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { NodeProps } from "@xyflow/react";
import { cn } from "cn";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { SelectionContextMenu } from "@/features/diagram/components/selection-context-menu";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { groupColorStyles } from "./group-node.colors";
import type { GroupNode } from "./group-node.types";

// The group body is click-through (see globals.css) so a marquee can start inside a group.
// Only the label and a thin ring along the border grab the pointer.
const edgeClassName = "pointer-events-auto absolute";

function GroupTitle({
    title,
    selected,
    className,
    ringClassName,
    onRename,
}: {
    title: string;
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
                    "nodrag pointer-events-auto w-48 outline-2 outline-primary/60",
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
            className={cn(labelClassName, "pointer-events-auto truncate whitespace-nowrap")}
            onDoubleClick={() => setEditing(true)}
        >
            {title}
        </span>
    );
}

export const GroupNodeComponent = memo(function GroupNodeComponent({
    id,
    data,
    selected,
}: NodeProps<GroupNode>) {
    const reduceMotion = useReducedMotion();
    const selectNode = useDiagramStore((state) => state.selectComponentNode);
    const renameGroup = useDiagramStore((state) => state.renameGroup);
    const colors = groupColorStyles[data.color];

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
                            "pointer-events-none relative size-full rounded-2xl border-2 border-dashed transition-colors",
                            colors.fill,
                            colors.border,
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
                <GroupTitle
                    title={data.title}
                    selected={selected}
                    className={colors.label}
                    ringClassName={colors.ring}
                    onRename={(title) => renameGroup(id, title)}
                />
            </ContextMenuTrigger>
            <SelectionContextMenu />
        </ContextMenu>
    );
});
