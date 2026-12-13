import { useState, type ReactElement } from "react";
import { Trash2 } from "lucide-react";
import { Toggle } from "@/components/ui/toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Member, MemberKind } from "./class-model";
const visibilityOptions = [
    ["+", "Public"],
    ["-", "Private"],
    ["#", "Protected"],
    ["~", "Package"],
] as const;

export const addLabels = { value: "Add value", field: "More field", method: "Add method" };

export function MemberEditor({
    kind,
    member,
    trigger,
    onSave,
    onRemove,
}: {
    kind: MemberKind;
    member?: Member;
    trigger: ReactElement;
    onSave: (next: Member) => void;
    onRemove?: () => void;
}) {
    const [open, setOpen] = useState(false);
    const [visibility, setVisibility] = useState<Member["visibility"]>("+");
    const [signature, setSignature] = useState("");
    const [isStatic, setStatic] = useState(false);
    const [isAbstract, setAbstract] = useState(false);
    const action = member ? "Edit " + kind : addLabels[kind];
    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                if (next) {
                    setSignature(member?.signature ?? "");
                    setStatic(Boolean(member?.static));
                    setAbstract(Boolean(member?.abstract));
                    setVisibility(member?.visibility ?? (kind === "field" ? "-" : "+"));
                }
                setOpen(next);
            }}
        >
            <PopoverTrigger render={trigger} />
            <PopoverContent
                side="right"
                sideOffset={12}
                className="nodrag nopan nowheel w-72 gap-3 p-4"
            >
                <PopoverTitle>{action}</PopoverTitle>
                <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (!signature.trim()) return;
                        onSave({
                            visibility,
                            signature: signature.trim(),
                            static: isStatic,
                            abstract: kind === "method" && isAbstract,
                        });
                        setOpen(false);
                    }}
                >
                    <Input
                        autoFocus
                        aria-label={kind + " signature"}
                        className="font-mono text-xs"
                        maxLength={160}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" && event.shiftKey) event.preventDefault();
                        }}
                        placeholder={
                            kind === "value"
                                ? "PENDING"
                                : kind === "field"
                                  ? "id: string"
                                  : "find(id: string): User"
                        }
                        value={signature}
                        onChange={(event) => setSignature(event.target.value)}
                    />
                    {kind !== "value" && (
                        <>
                            <ToggleGroup
                                aria-label="Visibility"
                                variant="outline"
                                value={[visibility]}
                                className="grid w-full grid-cols-4"
                                onValueChange={([value]) => {
                                    const option = visibilityOptions.find(
                                        ([symbol]) => symbol === value,
                                    );
                                    if (option) setVisibility(option[0]);
                                }}
                            >
                                {visibilityOptions.map(([symbol, label]) => (
                                    <Tooltip key={symbol}>
                                        <TooltipTrigger
                                            render={
                                                <ToggleGroupItem
                                                    value={symbol}
                                                    aria-label={label}
                                                    className="w-full font-mono"
                                                >
                                                    {symbol}
                                                </ToggleGroupItem>
                                            }
                                        />
                                        <TooltipContent side="bottom">{label}</TooltipContent>
                                    </Tooltip>
                                ))}
                            </ToggleGroup>
                            <div className="flex gap-2">
                                <Toggle
                                    variant="outline"
                                    size="sm"
                                    pressed={isStatic}
                                    onPressedChange={setStatic}
                                    className="flex-1 font-mono text-xs"
                                >
                                    static
                                </Toggle>
                                {kind === "method" && (
                                    <Toggle
                                        variant="outline"
                                        size="sm"
                                        pressed={isAbstract}
                                        onPressedChange={setAbstract}
                                        className="flex-1 font-mono text-xs"
                                    >
                                        abstract
                                    </Toggle>
                                )}
                            </div>
                        </>
                    )}
                    <div className="flex items-center justify-end gap-2">
                        {onRemove && (
                            <Button
                                type="button"
                                aria-label={"Delete " + kind}
                                size="icon-sm"
                                variant="destructive"
                                onClick={() => {
                                    setOpen(false);
                                    onRemove();
                                }}
                            >
                                <Trash2 />
                            </Button>
                        )}
                        <Button type="submit" size="sm" disabled={!signature.trim()}>
                            {member ? "Save" : action}
                        </Button>
                    </div>
                </form>
            </PopoverContent>
        </Popover>
    );
}
