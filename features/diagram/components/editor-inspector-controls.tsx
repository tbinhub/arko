"use client";

import { RotateCcw, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ColorPicker02 } from "@/components/shadcn-studio/color-picker/color-picker-02";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

export const inspectorPanelClassName =
    "m-3 flex h-[calc(100%-1.5rem)] min-h-0 flex-col overflow-hidden rounded-xl border bg-sidebar text-sidebar-foreground shadow-md";
export const inspectorSwitchClassName =
    "border-border/80 data-unchecked:bg-muted-foreground/30 [&_[data-slot=switch-thumb]]:shadow-sm [&_[data-slot=switch-thumb]]:ring-1 [&_[data-slot=switch-thumb]]:ring-black/10";

// One pressed look for every toggle in the inspectors.
export const inspectorPressedClassName = "data-pressed:border-foreground/20 data-pressed:bg-accent";
// Square icon toggles that sit beside a color or select, like Bold next to the text color.
export const inspectorIconToggleClassName = `size-9 shrink-0 shadow-xs ${inspectorPressedClassName}`;

export function InspectorSection({
    value,
    title,
    icon: Icon,
    children,
}: {
    value: string;
    title: string;
    icon: LucideIcon;
    children: ReactNode;
}) {
    return (
        <AccordionItem value={value} className="border-border/70 px-5">
            <AccordionTrigger className="py-4 hover:no-underline">
                <span className="flex items-center gap-2 text-muted-foreground">
                    <Icon aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
                    <span className="text-[11px] leading-none font-semibold tracking-[0.08em] uppercase">
                        {title}
                    </span>
                </span>
            </AccordionTrigger>
            <AccordionContent className="grid gap-4 px-0.5 pb-5">{children}</AccordionContent>
        </AccordionItem>
    );
}

export function InspectorSelect({
    label,
    ariaLabel,
    value,
    options,
    iconOnly = false,
    onValueChange,
}: {
    label: string;
    ariaLabel?: string;
    value: string;
    options: readonly { value: string; label: string; icon?: ReactNode }[];
    iconOnly?: boolean;
    onValueChange: (value: string) => void;
}) {
    const selectedOption = options.find((option) => option.value === value);

    return (
        <Field className="gap-1.5">
            <FieldLabel className="text-xs whitespace-nowrap text-muted-foreground">
                {label}
            </FieldLabel>
            <Select value={value} onValueChange={(next) => next && onValueChange(next)}>
                <SelectTrigger
                    aria-label={ariaLabel}
                    className="w-full border-border bg-background! text-foreground! shadow-xs hover:border-foreground/20"
                >
                    <SelectValue>
                        {selectedOption?.icon}
                        {!iconOnly ? selectedOption?.label : null}
                    </SelectValue>
                </SelectTrigger>
                <SelectContent className={iconOnly ? "min-w-(--anchor-width)" : undefined}>
                    {options.map((option) => (
                        <SelectItem
                            key={option.value}
                            value={option.value}
                            aria-label={option.label}
                            className={iconOnly ? "justify-center pr-7 pl-2" : undefined}
                        >
                            {option.icon}
                            {!iconOnly ? option.label : null}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    );
}

export function ColorControl({
    label,
    value,
    suggestedValue,
    onChange,
    trailing,
}: {
    label: string;
    value: `#${string}` | null;
    suggestedValue: string;
    onChange: (value: `#${string}` | null) => void;
    /** Extra controls shown after the reset button, such as a bold toggle for a text color. */
    trailing?: ReactNode;
}) {
    return (
        <Field className="gap-1.5">
            <FieldLabel className="text-xs text-muted-foreground">{label}</FieldLabel>
            <div className="flex items-center gap-1.5">
                <Popover>
                    <PopoverTrigger
                        render={
                            <Button
                                type="button"
                                variant="outline"
                                className="h-9 min-w-0 flex-1 justify-start gap-2 bg-background px-2 font-normal shadow-xs"
                                aria-label={`Choose ${label.toLowerCase()}`}
                            />
                        }
                    >
                        <span
                            className="size-5 shrink-0 rounded border"
                            style={{ backgroundColor: value ?? suggestedValue }}
                        />
                        <span className="truncate font-mono text-[11px] text-muted-foreground uppercase">
                            {(value ?? suggestedValue).replace("#", "")}
                        </span>
                    </PopoverTrigger>
                    <PopoverContent
                        align="start"
                        side="left"
                        className="w-80 border-0 bg-transparent p-0 shadow-none ring-0"
                    >
                        <ColorPicker02
                            value={value ?? suggestedValue}
                            onValueChange={(next) => onChange(next as `#${string}`)}
                        />
                    </PopoverContent>
                </Popover>
                <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    className="shadow-xs"
                    disabled={value === null}
                    aria-label={`Reset ${label.toLowerCase()}`}
                    onClick={() => onChange(null)}
                >
                    <RotateCcw className="size-3.5" />
                </Button>
                {trailing}
            </div>
        </Field>
    );
}
