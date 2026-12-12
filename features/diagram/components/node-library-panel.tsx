"use client";

import { useDeferredValue, useState } from "react";
import { ChevronsDown, ChevronsUp, PanelLeftClose, Search } from "lucide-react";
import { useReactFlow } from "@xyflow/react";
import { cn } from "cn";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
    ARKO_NODE_DRAG_TYPE,
    nodeLibraryGroups,
    type NodeLibraryItem,
} from "@/features/diagram/library/node-library";
import { isBrandedComponentIconName } from "@/features/diagram/nodes/component/component-node-icons";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { EditorPanelHeader } from "./editor-panel-header";

function LibraryItem({ item }: { item: NodeLibraryItem }) {
    const addComponentNode = useDiagramStore((state) => state.addComponentNode);
    const { screenToFlowPosition } = useReactFlow();
    const Icon = item.icon;

    function addAtCanvasCenter() {
        const position = screenToFlowPosition({
            x: window.innerWidth / 2,
            y: window.innerHeight / 2,
        });
        addComponentNode(item.createData(), { x: position.x - 112, y: position.y - 36 });
    }

    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <div
                        role="button"
                        tabIndex={0}
                        draggable
                        aria-label={`Add ${item.label}`}
                        className="group flex aspect-square min-w-0 cursor-grab touch-none flex-col items-center justify-center gap-2 rounded-lg border bg-background p-2 text-center shadow-xs select-none transition-[border-color,box-shadow,background-color] duration-150 hover:border-foreground/20 hover:bg-accent/50 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none active:cursor-grabbing active:bg-accent"
                        onClick={addAtCanvasCenter}
                        onDragStart={(event) => {
                            event.dataTransfer.effectAllowed = "copy";
                            event.dataTransfer.setData(ARKO_NODE_DRAG_TYPE, item.id);
                            event.dataTransfer.setData("text/plain", item.id);
                        }}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                addAtCanvasCenter();
                            }
                        }}
                    />
                }
            >
                <Icon
                    className={cn(
                        "pointer-events-none text-muted-foreground transition-colors group-hover:text-foreground",
                        isBrandedComponentIconName(item.iconName) ? "size-6" : "size-5",
                    )}
                    strokeWidth={1.8}
                />
                <span className="pointer-events-none block w-full truncate text-xs leading-tight font-medium">
                    {item.label}
                </span>
            </TooltipTrigger>
            <TooltipContent side="top">{item.label}</TooltipContent>
        </Tooltip>
    );
}

export function NodeLibraryPanel({ onHide }: { onHide: () => void }) {
    const [query, setQuery] = useState("");
    const [openGroups, setOpenGroups] = useState<string[]>(["service"]);
    const deferredQuery = useDeferredValue(query.trim().toLowerCase());
    const groups = nodeLibraryGroups
        .map((group) => ({
            ...group,
            items: group.items.filter((item) => item.label.toLowerCase().includes(deferredQuery)),
        }))
        .filter((group) => group.items.length > 0);
    const visibleOpenGroups = deferredQuery ? groups.map((group) => group.id) : openGroups;

    return (
        <aside className="m-3 flex h-[calc(100%-1.5rem)] min-w-0 flex-col overflow-hidden rounded-xl border bg-sidebar text-sidebar-foreground shadow-md">
            <div className="border-b">
                <EditorPanelHeader
                    title="Arko Library"
                    actions={
                        <>
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Expand all groups"
                                            onClick={() =>
                                                setOpenGroups(
                                                    nodeLibraryGroups.map((group) => group.id),
                                                )
                                            }
                                        />
                                    }
                                >
                                    <ChevronsDown />
                                </TooltipTrigger>
                                <TooltipContent>Expand all</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Collapse all groups"
                                            onClick={() => setOpenGroups([])}
                                        />
                                    }
                                >
                                    <ChevronsUp />
                                </TooltipTrigger>
                                <TooltipContent>Collapse all</TooltipContent>
                            </Tooltip>
                            <Separator orientation="vertical" className="mx-1 h-4! self-center!" />
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Hide component library"
                                            onClick={onHide}
                                        />
                                    }
                                >
                                    <PanelLeftClose />
                                </TooltipTrigger>
                                <TooltipContent>Hide panel</TooltipContent>
                            </Tooltip>
                        </>
                    }
                />
            </div>
            <div className="p-3">
                <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={query}
                        aria-label="Search nodes"
                        placeholder="Search nodes..."
                        className="bg-background pl-8 text-sm"
                        onChange={(event) => setQuery(event.currentTarget.value)}
                    />
                </div>
            </div>
            <ScrollArea className="min-h-0 flex-1">
                <div className="p-3">
                    {groups.length ? (
                        <Accordion
                            value={visibleOpenGroups}
                            onValueChange={(value) => {
                                if (!deferredQuery) setOpenGroups(value);
                            }}
                            multiple
                        >
                            {groups.map((group) => (
                                <AccordionItem key={group.id} value={group.id} className="border-0">
                                    <AccordionTrigger className="px-1 py-2.5 text-xs font-semibold tracking-wide uppercase hover:no-underline">
                                        {group.label}
                                    </AccordionTrigger>
                                    <AccordionContent className="grid grid-cols-4 gap-2 px-0.5 pb-3">
                                        {group.items.map((item) => (
                                            <LibraryItem key={item.id} item={item} />
                                        ))}
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    ) : (
                        <div className="py-10 text-center text-sm text-muted-foreground">
                            No nodes found.
                        </div>
                    )}
                </div>
            </ScrollArea>
        </aside>
    );
}
