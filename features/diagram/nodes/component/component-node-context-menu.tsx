"use client";

import { useState } from "react";
import {
    ArrowDown,
    ArrowUp,
    ChevronsDown,
    ChevronsUp,
    Clipboard,
    CodeXml,
    Copy,
    Image as ImageIcon,
    Layers2,
    LockKeyhole,
    Network,
    Scissors,
    Trash2,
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
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { getGroupableSelection } from "@/features/diagram/nodes/group/group-selection";
import { copyComponentNodeImage } from "./copy-component-node-image";

type ComponentNodeContextMenuProps = {
    nodeId: string;
    locked: boolean;
};

const itemClassName = "h-8 gap-2 px-2 text-[13px]";

export function ComponentNodeContextMenu({ nodeId, locked }: ComponentNodeContextMenuProps) {
    const [copyingImage, setCopyingImage] = useState(false);
    const document = useDiagramStore((state) => state.document);
    const selectedNodeIds = useDiagramStore((state) => state.selectedNodeIds);
    const getSelectionSnapshot = useDiagramStore((state) => state.getSelectionSnapshot);
    const pasteSelection = useDiagramStore((state) => state.pasteSelection);
    const duplicateSelection = useDiagramStore((state) => state.duplicateSelection);
    const duplicateComponentNode = useDiagramStore((state) => state.duplicateComponentNode);
    const deleteSelection = useDiagramStore((state) => state.deleteSelection);
    const deleteNode = useDiagramStore((state) => state.deleteNode);
    const moveLayer = useDiagramStore((state) => state.moveComponentNodeLayer);
    const toggleLock = useDiagramStore((state) => state.toggleComponentNodeLock);
    const canGroupSelection = getGroupableSelection(document.nodes, selectedNodeIds) !== null;
    const groupSelection = useDiagramStore((state) => state.groupSelection);
    const nodeIndex = document.nodes.findIndex((node) => node.id === nodeId);
    const selectionIncludesNode = selectedNodeIds.includes(nodeId);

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

    async function copyImage(format: "png" | "svg") {
        setCopyingImage(true);
        try {
            await copyComponentNodeImage(nodeId, format);
            toast.success(`Component copied as ${format.toUpperCase()}.`);
        } catch (error) {
            toast.error(
                error instanceof Error ? error.message : "The component could not be copied.",
            );
        } finally {
            setCopyingImage(false);
        }
    }

    return (
        <ContextMenuContent className="w-56 p-1.5">
            <ContextMenuItem className={itemClassName} onClick={() => void cutSelection()}>
                <Scissors />
                Cut
                <ContextMenuShortcut>Ctrl+X</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem className={itemClassName} onClick={() => void copySelection()}>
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
                disabled={copyingImage}
                onClick={() => void copyImage("png")}
            >
                <ImageIcon />
                Copy as PNG
            </ContextMenuItem>
            <ContextMenuItem
                className={itemClassName}
                disabled={copyingImage}
                onClick={() => void copyImage("svg")}
            >
                <CodeXml />
                Copy as SVG
            </ContextMenuItem>

            <ContextMenuSeparator />

            <ContextMenuItem
                className={itemClassName}
                disabled={nodeIndex === document.nodes.length - 1}
                onClick={() => moveLayer(nodeId, "forward")}
            >
                <ArrowUp />
                Bring forward
                <ContextMenuShortcut>Ctrl+]</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem
                className={itemClassName}
                disabled={nodeIndex <= 0}
                onClick={() => moveLayer(nodeId, "backward")}
            >
                <ArrowDown />
                Send backward
                <ContextMenuShortcut>Ctrl+[</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem
                className={itemClassName}
                disabled={nodeIndex === document.nodes.length - 1}
                onClick={() => moveLayer(nodeId, "front")}
            >
                <ChevronsUp />
                Bring to front
                <ContextMenuShortcut>Ctrl+Shift+]</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem
                className={itemClassName}
                disabled={nodeIndex <= 0}
                onClick={() => moveLayer(nodeId, "back")}
            >
                <ChevronsDown />
                Send to back
                <ContextMenuShortcut>Ctrl+Shift+[</ContextMenuShortcut>
            </ContextMenuItem>

            <ContextMenuSeparator />

            <ContextMenuItem
                className={itemClassName}
                onClick={() => {
                    if (selectionIncludesNode && selectedNodeIds.length > 1) duplicateSelection();
                    else duplicateComponentNode(nodeId);
                }}
            >
                <Layers2 />
                Duplicate
                <ContextMenuShortcut>Ctrl+D</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem className={itemClassName} onClick={() => toggleLock(nodeId)}>
                {locked ? <UnlockKeyhole /> : <LockKeyhole />}
                {locked ? "Unlock" : "Lock"}
                <ContextMenuShortcut>Ctrl+Shift+L</ContextMenuShortcut>
            </ContextMenuItem>

            <ContextMenuSeparator />

            <ContextMenuItem
                variant="destructive"
                className={itemClassName}
                onClick={() => {
                    if (selectionIncludesNode && selectedNodeIds.length > 1) deleteSelection();
                    else deleteNode(nodeId);
                }}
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
