import { useState } from "react";
import { Box, BoxSelect, Check, ListOrdered, Pencil, Plug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger, PopoverTitle } from "@/components/ui/popover";
import { classKindLabels, classKinds, type UmlClass } from "./class-model";

const typeIcons = {
    class: Box,
    abstract: BoxSelect,
    interface: Plug,
    enumeration: ListOrdered,
};

export function ClassTypePicker({
    data,
    onChange,
}: {
    data: UmlClass;
    onChange: (data: UmlClass) => void;
}) {
    const [open, setOpen] = useState(false);
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                render={
                    <Button
                        data-node-export-exclude
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        className="nodrag nopan absolute right-3"
                        aria-label="Edit class type"
                    >
                        <Pencil />
                    </Button>
                }
            />
            <PopoverContent
                side="right"
                sideOffset={32}
                className="nodrag nopan nowheel w-52 gap-1 rounded-xl p-2 shadow-lg"
            >
                <PopoverTitle className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Class type
                </PopoverTitle>
                {classKinds.map((kind) => {
                    const selected = (data.kind ?? "class") === kind;
                    const Icon = typeIcons[kind];
                    return (
                        <Button
                            key={kind}
                            type="button"
                            variant="ghost"
                            aria-pressed={selected}
                            className="h-9 justify-start gap-2.5 px-2.5 font-normal aria-pressed:bg-primary/10 aria-pressed:font-medium aria-pressed:text-primary"
                            onClick={() => {
                                if (!selected) onChange({ ...data, kind });
                                setOpen(false);
                            }}
                        >
                            <Icon className="size-4 opacity-80" />
                            {classKindLabels[kind]}
                            {selected && <Check className="ml-auto size-4" />}
                        </Button>
                    );
                })}
            </PopoverContent>
        </Popover>
    );
}
