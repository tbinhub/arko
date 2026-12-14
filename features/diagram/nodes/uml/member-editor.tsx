import { useState, type ReactElement, type RefObject } from "react";
import { Trash2 } from "lucide-react";
import { Toggle } from "@/components/ui/toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SignatureFields } from "./signature-fields";
import { parseSignature, serializeSignature, type Signature } from "./signature";
import { fieldModifiers, methodModifiers, type Member, type MemberKind } from "./class-model";
const visibilityOptions = [
    ["+", "Public"],
    ["-", "Private"],
    ["#", "Protected"],
    ["~", "Package"],
] as const;

export const addLabels = { value: "Add value", field: "Add field", method: "Add method" };

export function MemberEditor({
    anchor,
    kind,
    member,
    trigger,
    onSave,
    onRemove,
}: {
    anchor: RefObject<HTMLElement | null>;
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
    const [draft, setDraft] = useState<Signature | null>(null);
    const [extras, setExtras] = useState<NonNullable<Member["modifiers"]>>([]);
    const text = draft ? serializeSignature(draft, kind === "method") : signature;
    const invalid =
        !text.trim() ||
        text.trim().length > 512 ||
        !!(draft && (!draft.name.trim() || draft.parameters.some((p) => !p.name.trim())));
    const action = member ? "Edit " + kind : addLabels[kind];
    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                if (next) {
                    setDraft(null);
                    setExtras(member?.modifiers ?? []);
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
                anchor={anchor}
                side="right"
                sideOffset={16}
                className="nodrag nopan nowheel max-h-[min(80dvh,var(--available-height))] w-80 overflow-y-auto gap-3 p-4"
            >
                <PopoverTitle>{action}</PopoverTitle>
                <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (invalid) return;
                        onSave({
                            visibility,
                            signature: text.trim(),
                            modifiers: extras,
                            static: isStatic,
                            abstract: kind === "method" && isAbstract,
                        });
                        setOpen(false);
                    }}
                >
                    {kind !== "value" && (
                        <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                                if (draft) {
                                    setSignature(text);
                                    setDraft(null);
                                } else setDraft(parseSignature(signature, kind === "method"));
                            }}
                        >
                            {draft ? "Edit signature" : "Edit structured fields"}
                        </Button>
                    )}
                    {draft ? (
                        <SignatureFields
                            value={draft}
                            method={kind === "method"}
                            onChange={setDraft}
                        />
                    ) : (
                        <Input
                            autoFocus
                            aria-label={kind + " signature"}
                            className="font-mono text-xs"
                            maxLength={512}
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
                    )}
                    {text.length > 512 && (
                        <p className="text-xs text-destructive">
                            Limit the signature to 512 characters.
                        </p>
                    )}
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
                            <div
                                className={
                                    kind === "field"
                                        ? "grid grid-cols-2 gap-1.5"
                                        : "grid grid-cols-3 gap-1.5"
                                }
                            >
                                <Toggle
                                    variant="outline"
                                    size="sm"
                                    pressed={isStatic}
                                    onPressedChange={setStatic}
                                    className="px-1 font-mono text-xs"
                                >
                                    static
                                </Toggle>
                                {kind === "method" && (
                                    <Toggle
                                        variant="outline"
                                        size="sm"
                                        pressed={isAbstract}
                                        onPressedChange={setAbstract}
                                        className="px-1 font-mono text-xs"
                                    >
                                        abstract
                                    </Toggle>
                                )}
                                {(kind === "field" ? fieldModifiers : methodModifiers).map((m) => (
                                    <Toggle
                                        key={m}
                                        variant="outline"
                                        size="sm"
                                        className="px-1 font-mono text-xs"
                                        pressed={extras.includes(m)}
                                        onPressedChange={(on) =>
                                            setExtras(
                                                on ? [...extras, m] : extras.filter((x) => x !== m),
                                            )
                                        }
                                    >
                                        {m}
                                    </Toggle>
                                ))}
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
                        <Button type="submit" size="sm" disabled={invalid}>
                            {member ? "Save" : action}
                        </Button>
                    </div>
                </form>
            </PopoverContent>
        </Popover>
    );
}
