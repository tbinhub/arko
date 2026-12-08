"use client";

import { Layers2, Network, Trash2, Ungroup } from "lucide-react";
import {
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuSeparator,
    ContextMenuShortcut,
} from "@/components/ui/context-menu";
import { getGroupableSelection } from "@/features/diagram/nodes/group/group-selection";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";

const itemClassName = "h-8 gap-2 px-2 text-[13px]";

export function SelectionContextMenu() {
    const canGroupSelection = useDiagramStore(
        (state) =>
            state.selectedNodeIds.length >= 2 &&
            getGroupableSelection(state.document.nodes, state.selectedNodeIds) !== null,
    );
    const canUngroupSelection = useDiagramStore(
        (state) =>
            state.selectedNodeIds.length > 0 &&
            state.document.nodes.some(
                (node) => node.type === "group" && state.selectedNodeIds.includes(node.id),
            ),
    );
    const hasSelection = useDiagramStore((state) => state.selectedNodeIds.length > 0);
    const groupSelection = useDiagramStore((state) => state.groupSelection);
    const ungroupSelection = useDiagramStore((state) => state.ungroupSelection);
    const duplicateSelection = useDiagramStore((state) => state.duplicateSelection);
    const deleteSelection = useDiagramStore((state) => state.deleteSelection);

    return (
        <ContextMenuContent className="w-60 p-1.5">
            <ContextMenuItem
                className={itemClassName}
                disabled={!canGroupSelection}
                onClick={groupSelection}
            >
                <Network />
                Group
                <ContextMenuShortcut>Ctrl+G</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem
                className={itemClassName}
                disabled={!canUngroupSelection}
                onClick={ungroupSelection}
            >
                <Ungroup />
                Ungroup
                <ContextMenuShortcut>Ctrl+Shift+G</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem
                className={itemClassName}
                disabled={!hasSelection}
                onClick={duplicateSelection}
            >
                <Layers2 />
                Duplicate
                <ContextMenuShortcut>Ctrl+D</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem
                variant="destructive"
                className={itemClassName}
                disabled={!hasSelection}
                onClick={deleteSelection}
            >
                <Trash2 />
                Delete
                <ContextMenuShortcut className="group-focus/context-menu-item:text-destructive">
                    Del
                </ContextMenuShortcut>
            </ContextMenuItem>
        </ContextMenuContent>
    );
}
