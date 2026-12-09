"use client";

import { useState } from "react";
import { CodeXml, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { ContextMenuItem } from "@/components/ui/context-menu";
import {
    copySelectionImage,
    type SelectionImageFormat,
} from "@/features/diagram/model/copy-selection-image";
import { collectDescendantIds } from "@/features/diagram/nodes/group/group-selection";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";

const itemClassName = "h-8 gap-2 px-2 text-[13px]";

/**
 * "Copy as PNG / SVG" for the current selection. `nodeId` is the node that was right-clicked;
 * when it is not part of the selection only that node is copied.
 */
export function CopyImageMenuItems({ nodeId }: { nodeId?: string }) {
    const [copying, setCopying] = useState(false);
    const hasSelection = useDiagramStore((state) => state.selectedNodeIds.length > 0);
    const document = useDiagramStore((state) => state.document);
    const selected = useDiagramStore((state) => state.selectedNodeIds);

    async function copy(format: SelectionImageFormat) {
        const roots = nodeId && !selected.includes(nodeId) ? [nodeId] : selected;
        const nodeIds = collectDescendantIds(document.nodes, roots);
        const edgeIds = document.edges
            .filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target))
            .map((edge) => edge.id);

        setCopying(true);
        try {
            await copySelectionImage([...nodeIds], edgeIds, format);
            toast.success(`Copied as ${format.toUpperCase()}.`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "The image could not be copied.");
        } finally {
            setCopying(false);
        }
    }

    const disabled = copying || (!nodeId && !hasSelection);

    return (
        <>
            <ContextMenuItem
                className={itemClassName}
                disabled={disabled}
                onClick={() => void copy("png")}
            >
                <ImageIcon />
                Copy as PNG
            </ContextMenuItem>
            <ContextMenuItem
                className={itemClassName}
                disabled={disabled}
                onClick={() => void copy("svg")}
            >
                <CodeXml />
                Copy as SVG
            </ContextMenuItem>
        </>
    );
}
