"use client";

import { createElement, useMemo, useState } from "react";
import { ChevronsUpDown, Search } from "lucide-react";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "cn";
import { nodeLibraryGroups } from "@/features/diagram/library/node-library";
import {
    componentIconGroups,
    getComponentIconLabel,
    isBrandedComponentIconName,
    type ComponentIconName,
} from "./component-icon-names";
import { getComponentIcon } from "./component-node-icons";

// Outline system icons come first
const systemSections = [
    { id: "service", label: "System", sourceIds: ["lucide", "tabler"] },
    { id: "lucide", label: "Lucide", sourceIds: ["lucide-more"] },
    { id: "tabler", label: "Tabler", sourceIds: ["tabler-more"] },
].map(({ sourceIds, ...section }) => ({
    ...section,
    names: sourceIds.flatMap(
        (sourceId) => componentIconGroups.find((group) => group.id === sourceId)?.names ?? [],
    ),
}));

// Brand icons are read from the node library so the two never drift apart
const brandSections = nodeLibraryGroups
    .filter((group) => !["service", "advance"].includes(group.id))
    .map(({ id, label, items }) => ({ id, label, names: items.map((item) => item.iconName) }));

const pickerSections = [...systemSections, ...brandSections];

// Hundreds of icons at once would slow the popover down so they arrive while scrolling
const ICON_BATCH = 120;

function IconCell({
    name,
    selected,
    onSelect,
}: {
    name: ComponentIconName;
    selected: boolean;
    onSelect: (name: ComponentIconName) => void;
}) {
    const label = getComponentIconLabel(name);

    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <button
                        type="button"
                        aria-label={label}
                        aria-pressed={selected}
                        onClick={() => onSelect(name)}
                        className={cn(
                            "flex aspect-square items-center justify-center rounded-lg border bg-background text-foreground shadow-xs transition-[border-color,box-shadow,background-color] duration-150 hover:border-foreground/20 hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none",
                            selected && "border-primary bg-accent ring-2 ring-primary/30",
                        )}
                    />
                }
            >
                {createElement(getComponentIcon(name), {
                    className: isBrandedComponentIconName(name) ? "size-6" : "size-5",
                })}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    );
}

export function ComponentIconPicker({
    value,
    onValueChange,
}: {
    value: ComponentIconName;
    onValueChange: (value: ComponentIconName) => void;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [openGroups, setOpenGroups] = useState<string[]>([]);
    const [limit, setLimit] = useState(ICON_BATCH);
    const SelectedIcon = getComponentIcon(value);

    const sections = useMemo(() => {
        const normalized = query.trim().toLowerCase();

        return pickerSections
            .map((group) => ({
                ...group,
                names: group.names.filter(
                    (name) =>
                        !normalized ||
                        `${name} ${getComponentIconLabel(name)}`.toLowerCase().includes(normalized),
                ),
            }))
            .filter((group) => group.names.length > 0);
    }, [query]);
    const searching = query.trim().length > 0;
    const selectedGroupId = pickerSections.find((group) => group.names.includes(value))?.id;
    const visibleOpenGroups = searching ? sections.map((group) => group.id) : openGroups;

    function selectIcon(name: ComponentIconName) {
        onValueChange(name);
        setOpen(false);
    }

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (next) setOpenGroups(selectedGroupId ? [selectedGroupId] : []);
                setLimit(ICON_BATCH);
                if (!next) {
                    setQuery("");
                }
            }}
        >
            <PopoverTrigger
                render={
                    <Button
                        type="button"
                        variant="outline"
                        className="h-9 w-full justify-start border-border bg-background! px-3 font-normal text-foreground! shadow-xs hover:border-foreground/20"
                        aria-label="Choose component icon"
                    />
                }
            >
                {createElement(SelectedIcon, {
                    className: isBrandedComponentIconName(value) ? "size-4.5" : "size-4",
                })}
                <span className="flex-1 truncate text-left">{getComponentIconLabel(value)}</span>
                <ChevronsUpDown className="text-muted-foreground" />
            </PopoverTrigger>
            <PopoverContent
                side="left"
                sideOffset={12}
                align="start"
                className="flex h-[min(34rem,80vh)] w-[22rem] flex-col gap-3 p-4"
            >
                <div>
                    <p className="text-sm font-semibold">Select an icon</p>
                    <p className="text-xs text-muted-foreground">Choose an icon for this node</p>
                </div>
                <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={query}
                        aria-label="Search icons"
                        placeholder="Search…"
                        className="pl-8 text-sm"
                        onChange={(event) => {
                            setQuery(event.currentTarget.value);
                            setLimit(ICON_BATCH);
                        }}
                    />
                </div>
                <div
                    className="-mr-2 min-h-0 flex-1 overflow-y-auto pr-2"
                    onScroll={(event) => {
                        const list = event.currentTarget;
                        if (list.scrollHeight - list.scrollTop - list.clientHeight < 240) {
                            const longest = Math.max(
                                ...sections.map((group) => group.names.length),
                            );
                            setLimit((current) => Math.min(current + ICON_BATCH, longest));
                        }
                    }}
                >
                    {sections.length ? (
                        <Accordion
                            value={visibleOpenGroups}
                            onValueChange={(next) => {
                                if (!searching) setOpenGroups(next);
                            }}
                            multiple
                        >
                            {sections.map((group) => (
                                <AccordionItem key={group.id} value={group.id} className="border-0">
                                    <AccordionTrigger className="px-1 py-2.5 text-xs font-semibold tracking-wide uppercase hover:no-underline">
                                        {group.label}
                                    </AccordionTrigger>
                                    <AccordionContent className="grid grid-cols-6 gap-1.5 px-0.5 pb-3">
                                        {group.names.slice(0, limit).map((name) => (
                                            <IconCell
                                                key={name}
                                                name={name}
                                                selected={name === value}
                                                onSelect={selectIcon}
                                            />
                                        ))}
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    ) : (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No icons found.
                        </p>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}
