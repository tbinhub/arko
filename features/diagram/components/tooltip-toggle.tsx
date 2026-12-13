"use client";

import type { ComponentProps, ReactNode } from "react";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * Toggle buttons that only show an icon or a swatch need a name on hover. This puts the same
 * tooltip on all of them, in place of the browser's plain `title` bubble.
 */
export function TooltipToggleGroupItem({
    tooltip,
    children,
    ...props
}: ComponentProps<typeof ToggleGroupItem> & { tooltip: ReactNode }) {
    return (
        <Tooltip>
            <TooltipTrigger render={<ToggleGroupItem {...props} />}>{children}</TooltipTrigger>
            <TooltipContent side="top">{tooltip}</TooltipContent>
        </Tooltip>
    );
}

export function TooltipToggle({
    tooltip,
    children,
    ...props
}: ComponentProps<typeof Toggle> & { tooltip: ReactNode }) {
    return (
        <Tooltip>
            <TooltipTrigger render={<Toggle {...props} />}>{children}</TooltipTrigger>
            <TooltipContent side="top">{tooltip}</TooltipContent>
        </Tooltip>
    );
}

export function capitalize(value: string) {
    return value.charAt(0).toUpperCase() + value.slice(1);
}
