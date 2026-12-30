"use client";

import {
    ArrowDown,
    ArrowUp,
    ChevronsDown,
    ChevronsUp,
    Clipboard,
    Copy,
    Layers2,
    LockKeyhole,
    Network,
    Scissors,
    Trash2,
    Ungroup,
    UnlockKeyhole,
} from "lucide-react";
import { toast } from "sonner";
import {
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuSeparator,
    ContextMenuShortcut,
} from "@/components/ui/context-menu";
import {
    hasCachedDiagramSelection,
    readDiagramSelection,
    writeDiagramSelection,
} from "@/features/diagram/model/diagram-clipboard";
import { CopyImageMenuItems } from "./copy-image-menu-items";
import { getGroupableSelection } from "@/features/diagram/nodes/group/group-selection";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";

const itemClassName = "h-8 gap-2 px-2 text-[13px]";

/** Context menu shared by the canvas and by groups; `groupId` adds the group-only entries. */
export function SelectionContextMenu(props: { groupId?: string; locked?: boolean }) {
    return (
        <ContextMenuContent className="w-60 p-1.5">
            <SelectionMenuItems {...props} />
        </ContextMenuContent>
    );
}

// Mounted only while the menu is open so a closed menu never follows the diagram
function SelectionMenuItems({ groupId, locked = false }: { groupId?: string; locked?: boolean }) {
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
    // Layer position among siblings; `isFront`/`isBack` are primitives so the selector is stable.
    const isFront = useDiagramStore((state) => {
        const group = state.document.nodes.find((node) => node.id === groupId);
        if (!group) return true;
        const siblings = state.document.nodes.filter((node) => node.parentId === group.parentId);
        return siblings[siblings.length - 1]?.id === groupId;
    });
    const isBack = useDiagramStore((state) => {
        const group = state.document.nodes.find((node) => node.id === groupId);
        if (!group) return true;
        return (
            state.document.nodes.find((node) => node.parentId === group.parentId)?.id === groupId
        );
    });
    const getSelectionSnapshot = useDiagramStore((state) => state.getSelectionSnapshot);
    const pasteSelection = useDiagramStore((state) => state.pasteSelection);
    const groupSelection = useDiagramStore((state) => state.groupSelection);
    const ungroupSelection = useDiagramStore((state) => state.ungroupSelection);
    const duplicateSelection = useDiagramStore((state) => state.duplicateSelection);
    const deleteSelection = useDiagramStore((state) => state.deleteSelection);
    const moveLayer = useDiagramStore((state) => state.moveComponentNodeLayer);
    const toggleLock = useDiagramStore((state) => state.toggleComponentNodeLock);

    async function copySelection() {
        const snapshot = getSelectionSnapshot();
        if (!snapshot) return false;

        try {
            await writeDiagramSelection(snapshot);
        } catch {
            // The in-memory copy is still available when browser clipboard access is denied.
        }
        return true;
    }

    async function cutSelection() {
        if (await copySelection()) deleteSelection();
    }

    async function pasteClipboard() {
        const snapshot = await readDiagramSelection();
        if (!snapshot) {
            toast.error("No Arko components found on the clipboard.");
            return;
        }
        pasteSelection(snapshot);
    }

    return (
        <>
            <ContextMenuItem
                className={itemClassName}
                disabled={!hasSelection}
                onClick={() => void cutSelection()}
            >
                <Scissors />
                Cut
                <ContextMenuShortcut>Ctrl+X</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem
                className={itemClassName}
                disabled={!hasSelection}
                onClick={() => void copySelection()}
            >
                <Copy />
                Copy
                <ContextMenuShortcut>Ctrl+C</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem
                className={itemClassName}
                disabled={!hasCachedDiagramSelection()}
                onClick={() => void pasteClipboard()}
            >
                <Clipboard />
                Paste
                <ContextMenuShortcut>Ctrl+V</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuSeparator />
            <CopyImageMenuItems nodeId={groupId} />
            <ContextMenuSeparator />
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
            {groupId ? (
                <>
                    <ContextMenuSeparator />
                    <ContextMenuItem
                        className={itemClassName}
                        disabled={isFront}
                        onClick={() => moveLayer(groupId, "forward")}
                    >
                        <ArrowUp />
                        Bring forward
                        <ContextMenuShortcut>Ctrl+]</ContextMenuShortcut>
                    </ContextMenuItem>
                    <ContextMenuItem
                        className={itemClassName}
                        disabled={isBack}
                        onClick={() => moveLayer(groupId, "backward")}
                    >
                        <ArrowDown />
                        Send backward
                        <ContextMenuShortcut>Ctrl+[</ContextMenuShortcut>
                    </ContextMenuItem>
                    <ContextMenuItem
                        className={itemClassName}
                        disabled={isFront}
                        onClick={() => moveLayer(groupId, "front")}
                    >
                        <ChevronsUp />
                        Bring to front
                        <ContextMenuShortcut>Ctrl+Shift+]</ContextMenuShortcut>
                    </ContextMenuItem>
                    <ContextMenuItem
                        className={itemClassName}
                        disabled={isBack}
                        onClick={() => moveLayer(groupId, "back")}
                    >
                        <ChevronsDown />
                        Send to back
                        <ContextMenuShortcut>Ctrl+Shift+[</ContextMenuShortcut>
                    </ContextMenuItem>
                </>
            ) : null}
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
            {groupId ? (
                <ContextMenuItem className={itemClassName} onClick={() => toggleLock(groupId)}>
                    {locked ? <UnlockKeyhole /> : <LockKeyhole />}
                    {locked ? "Unlock" : "Lock"}
                    <ContextMenuShortcut>Ctrl+Shift+L</ContextMenuShortcut>
                </ContextMenuItem>
            ) : null}
            <ContextMenuSeparator />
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
        </>
    );
}
