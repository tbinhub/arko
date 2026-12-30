"use client";

import { useState } from "react";
import { ChevronDown, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
    getAutoLayoutScope,
    type AutoLayoutDirection,
    type AutoLayoutSpacing,
} from "@/features/diagram/model/auto-layout";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";

const directionOptions: { value: AutoLayoutDirection | "auto"; label: string }[] = [
    { value: "auto", label: "Auto" },
    { value: "horizontal", label: "Horizontal" },
    { value: "vertical", label: "Vertical" },
];
const spacingOptions: { value: AutoLayoutSpacing; label: string }[] = [
    { value: "compact", label: "Compact" },
    { value: "normal", label: "Normal" },
    { value: "spacious", label: "Spacious" },
];

function LayoutOptionRow<T extends string>({
    label,
    options,
    value,
    onChange,
}: {
    label: string;
    options: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <span className="px-0.5 text-xs font-medium text-muted-foreground">{label}</span>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                {options.map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={value === option.value}
                        onClick={() => onChange(option.value)}
                        className="rounded-md px-1.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
                    >
                        {option.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

/** Arranges the diagram or the picked part of it with a small menu for how it does so. */
export function AutoLayoutControl() {
    const autoLayout = useDiagramStore((state) => state.autoLayout);
    const layoutsSelection = useDiagramStore(
        (state) => getAutoLayoutScope(state.document.nodes, state.selectedNodeIds) !== null,
    );
    const canAutoLayout = useDiagramStore((state) => state.document.nodes.length >= 2);
    const [layoutDirection, setLayoutDirection] = useState<AutoLayoutDirection | "auto">("auto");
    const [layoutSpacing, setLayoutSpacing] = useState<AutoLayoutSpacing>("normal");

    return (
        <div className="flex shrink-0 items-center">
            <Tooltip>
                <TooltipTrigger
                    render={
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 rounded-r-none"
                            disabled={!canAutoLayout}
                            aria-label="Auto layout"
                            onClick={() =>
                                autoLayout({ direction: layoutDirection, spacing: layoutSpacing })
                            }
                        />
                    }
                >
                    <LayoutGrid className="size-4" />
                </TooltipTrigger>
                <TooltipContent side="bottom">
                    {layoutsSelection ? "Auto layout selection" : "Auto layout"}
                </TooltipContent>
            </Tooltip>
            <Popover>
                <PopoverTrigger
                    render={
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-5 rounded-l-none"
                            disabled={!canAutoLayout}
                            aria-label="Layout options"
                        />
                    }
                >
                    <ChevronDown className="size-3.5" />
                </PopoverTrigger>
                <PopoverContent align="center" className="w-60">
                    <LayoutOptionRow
                        label="Layout"
                        options={directionOptions}
                        value={layoutDirection}
                        onChange={setLayoutDirection}
                    />
                    <LayoutOptionRow
                        label="Spacing"
                        options={spacingOptions}
                        value={layoutSpacing}
                        onChange={setLayoutSpacing}
                    />
                </PopoverContent>
            </Popover>
        </div>
    );
}
