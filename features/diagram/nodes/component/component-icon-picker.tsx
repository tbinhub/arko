"use client";

import { createElement, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    componentIconNames,
    getComponentIcon,
    type ComponentIconName,
} from "./component-node-icons";

function iconLabel(name: string) {
    return name
        .split("-")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
}

export function ComponentIconPicker({
    value,
    onValueChange,
}: {
    value: ComponentIconName;
    onValueChange: (value: ComponentIconName) => void;
}) {
    const [open, setOpen] = useState(false);
    const SelectedIcon = getComponentIcon(value);

    return (
        <Popover open={open} onOpenChange={setOpen}>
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
                {createElement(SelectedIcon)}
                <span className="flex-1 text-left">{iconLabel(value)}</span>
                <ChevronsUpDown className="text-muted-foreground" />
            </PopoverTrigger>
            <PopoverContent side="left" sideOffset={12} align="start" className="w-80 p-0">
                <Command>
                    <CommandInput placeholder="Search icons…" />
                    <CommandList>
                        <CommandEmpty>No icons found.</CommandEmpty>
                        <CommandGroup heading="Lucide icons">
                            {componentIconNames.map((name) => {
                                const Icon = getComponentIcon(name);
                                return (
                                    <CommandItem
                                        key={name}
                                        value={`${name} ${iconLabel(name)}`}
                                        checked={name === value}
                                        onSelect={() => {
                                            onValueChange(name);
                                            setOpen(false);
                                        }}
                                    >
                                        <Icon />
                                        {iconLabel(name)}
                                    </CommandItem>
                                );
                            })}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
