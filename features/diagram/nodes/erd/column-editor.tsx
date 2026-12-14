import { TooltipToggleGroupItem } from "../../components/tooltip-toggle";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { generationModes } from "./constraints";
import { useId, useState, type ReactElement, type RefObject } from "react";
import {
    Ban,
    Fingerprint,
    ListOrdered,
    Plus,
    SquareFunction,
    Check,
    ChevronDown,
    Columns3,
    Trash2,
    X,
} from "lucide-react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
    TABLE_COLUMN_DEFAULT_MAX_LENGTH,
    TABLE_COLUMN_NAME_MAX_LENGTH,
    TABLE_COLUMN_NOTE_MAX_LENGTH,
    TABLE_COLUMN_TYPE_MAX_LENGTH,
    columnTypeGroups,
    type TableColumn,
} from "./table-model";

const generationOptions = {
    none: { label: "None", icon: Ban },
    identity: { label: "Identity", icon: Fingerprint },
    "auto-increment": { label: "Auto increment", icon: Plus },
    sequence: { label: "Sequence", icon: ListOrdered },
    generated: { label: "Generated column", icon: SquareFunction },
} as const;

const flags = [
    { key: "primaryKey", short: "PK", label: "Primary key" },
    { key: "foreignKey", short: "FK", label: "Foreign key" },
    { key: "notNull", short: "NN", label: "Not null" },
    { key: "unique", short: "UQ", label: "Unique" },
] as const;
type Flag = (typeof flags)[number]["key"];
/** What the editor fills in; the column keeps (or is later given) its own id. */
export type ColumnDraft = Omit<TableColumn, "id">;

/** The column's type: typed freely, or picked from the common SQL types in the menu. */
function ColumnTypeInput({
    id,
    value,
    onChange,
}: {
    id: string;
    value: string;
    onChange: (type: string) => void;
}) {
    return (
        <InputGroup className="h-9 border-border bg-background shadow-xs">
            <InputGroupInput
                id={id}
                aria-label="Column type"
                className="font-mono md:text-[13px]"
                maxLength={TABLE_COLUMN_TYPE_MAX_LENGTH}
                placeholder="varchar(255)"
                value={value}
                onChange={(event) => onChange(event.currentTarget.value)}
            />
            <DropdownMenu>
                <DropdownMenuTrigger
                    render={
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label="Choose column type"
                            className="mr-1"
                        />
                    }
                >
                    <ChevronDown />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="nodrag nopan nowheel max-h-64 w-52">
                    {columnTypeGroups.map((group) => (
                        <DropdownMenuGroup key={group.label}>
                            <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
                            {group.types.map((type) => (
                                <DropdownMenuItem
                                    key={type}
                                    className="font-mono text-xs"
                                    onClick={() => onChange(type)}
                                >
                                    {type}
                                    {type === value && (
                                        <Check className="ml-auto size-4 text-primary" />
                                    )}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuGroup>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>
        </InputGroup>
    );
}

export function ColumnEditor({
    anchor,
    column,
    trigger,
    onSave,
    onRemove,
}: {
    anchor: RefObject<HTMLElement | null>;
    column?: TableColumn;
    trigger: ReactElement;
    onSave: (column: ColumnDraft) => void;
    onRemove?: () => void;
}) {
    const id = useId();
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    const [type, setType] = useState("");
    const [defaultValue, setDefaultValue] = useState("");
    const [note, setNote] = useState("");
    const [generation, setGeneration] = useState<(typeof generationModes)[number]>("none");
    const [generationValue, setGenerationValue] = useState("");
    const [checked, setChecked] = useState<Record<Flag, boolean>>({
        primaryKey: false,
        foreignKey: false,
        notNull: false,
        unique: false,
    });
    const action = column ? "Edit column" : "Add column";

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                if (next) {
                    setGeneration(column?.generation ?? "none");
                    setGenerationValue(column?.generationValue ?? "");
                    setName(column?.name ?? "");
                    setType(column?.type ?? "");
                    setDefaultValue(column?.defaultValue ?? "");
                    setNote(column?.note ?? "");
                    setChecked({
                        primaryKey: Boolean(column?.primaryKey),
                        foreignKey: Boolean(column?.foreignKey),
                        notNull: Boolean(column?.notNull),
                        unique: Boolean(column?.unique),
                    });
                }
                setOpen(next);
            }}
        >
            <PopoverTrigger render={trigger} />
            <PopoverContent
                anchor={anchor}
                side="right"
                sideOffset={16}
                className="nodrag nopan nowheel max-h-[min(var(--available-height),calc(100dvh-2rem))] w-75 max-w-[calc(100vw-1.5rem)] gap-4 overflow-y-auto overscroll-contain rounded-xl p-4 shadow-lg"
            >
                <div className="flex items-center justify-between">
                    <PopoverTitle className="flex items-center gap-2 text-sm font-semibold">
                        <Columns3 className="size-4 text-primary" />
                        {action}
                    </PopoverTitle>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Close"
                        className="text-muted-foreground"
                        onClick={() => setOpen(false)}
                    >
                        <X />
                    </Button>
                </div>
                <form
                    className="grid gap-3.5"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (!name.trim()) return;
                        const next: ColumnDraft = {
                            name: name.trim(),
                            type: type.trim() || "varchar(255)",
                        };
                        for (const { key } of flags) if (checked[key]) next[key] = true;
                        if (column?.inferredForeignKey) next.inferredForeignKey = true;
                        if (generation !== "none") {
                            next.generation = generation;
                            if (generationValue.trim())
                                next.generationValue = generationValue.trim();
                        }
                        if (generation === "none" && defaultValue.trim())
                            next.defaultValue = defaultValue.trim();
                        if (note.trim()) next.note = note.trim();
                        onSave(next);
                        setOpen(false);
                    }}
                >
                    <Field className="gap-1.5">
                        <FieldLabel className="text-xs" htmlFor={id + "-name"}>
                            Column name
                        </FieldLabel>
                        <Input
                            id={id + "-name"}
                            autoFocus
                            className="border-border bg-background font-mono shadow-xs md:text-[13px]"
                            maxLength={TABLE_COLUMN_NAME_MAX_LENGTH}
                            placeholder="user_id"
                            value={name}
                            onChange={(event) => setName(event.currentTarget.value)}
                        />
                    </Field>
                    <Field className="gap-1.5">
                        <FieldLabel className="text-xs" htmlFor={id + "-type"}>
                            Data type
                        </FieldLabel>
                        <ColumnTypeInput id={id + "-type"} value={type} onChange={setType} />
                    </Field>
                    <fieldset className="min-w-0">
                        <legend className="mb-1.5 text-xs font-medium">Constraints</legend>
                        <div className="grid grid-cols-4 gap-2">
                            {flags.map(({ key, short, label }) => (
                                <Tooltip key={key}>
                                    <TooltipTrigger
                                        render={
                                            <Toggle
                                                variant="outline"
                                                aria-label={label}
                                                pressed={checked[key]}
                                                onPressedChange={(pressed) =>
                                                    setChecked((current) => ({
                                                        ...current,
                                                        [key]: pressed,
                                                    }))
                                                }
                                                className="w-full border-border bg-background font-mono text-xs shadow-xs aria-pressed:bg-primary/10 data-pressed:border-primary/40 data-pressed:bg-primary/10 data-pressed:text-primary"
                                            />
                                        }
                                    >
                                        {short}
                                    </TooltipTrigger>
                                    <TooltipContent side="bottom">{label}</TooltipContent>
                                </Tooltip>
                            ))}
                        </div>
                    </fieldset>
                    <fieldset className="min-w-0">
                        <legend className="mb-1.5 text-xs font-medium">Generation</legend>
                        <ToggleGroup
                            aria-label="Generation"
                            variant="outline"
                            className="grid w-full grid-cols-5"
                            value={[generation]}
                            onValueChange={([value]) => {
                                const next = generationModes.find((mode) => mode === value);
                                if (!next || next === generation) return;
                                setGeneration(next);
                                setGenerationValue("");
                            }}
                        >
                            {generationModes.map((mode) => {
                                const { label, icon: Icon } = generationOptions[mode];
                                return (
                                    <TooltipToggleGroupItem
                                        key={mode}
                                        value={mode}
                                        aria-label={label}
                                        tooltip={label}
                                        className="w-full border-border bg-background px-0 shadow-xs data-pressed:border-primary/40 data-pressed:bg-primary/10 data-pressed:text-primary"
                                    >
                                        <Icon className="size-4" />
                                    </TooltipToggleGroupItem>
                                );
                            })}
                        </ToggleGroup>
                    </fieldset>
                    {generation !== "none" && (
                        <Input
                            aria-label="Generation options"
                            placeholder={
                                generation === "generated"
                                    ? "Expression, e.g. price * quantity"
                                    : generation === "sequence"
                                      ? "Sequence name"
                                      : generation === "identity"
                                        ? "e.g. START WITH 1 INCREMENT BY 1"
                                        : "Starting value"
                            }
                            value={generationValue}
                            onChange={(e) => setGenerationValue(e.target.value)}
                        />
                    )}
                    {generation === "none" && (
                        <>
                            <Field className="gap-1.5">
                                <FieldLabel className="text-xs" htmlFor={id + "-default"}>
                                    Value
                                </FieldLabel>
                                <Input
                                    id={id + "-default"}
                                    className="border-border bg-background font-mono shadow-xs md:text-[13px]"
                                    maxLength={TABLE_COLUMN_DEFAULT_MAX_LENGTH}
                                    placeholder="default, e.g. now()"
                                    value={defaultValue}
                                    onChange={(event) => setDefaultValue(event.currentTarget.value)}
                                />
                            </Field>
                        </>
                    )}
                    <Field className="gap-1.5">
                        <FieldLabel className="text-xs" htmlFor={id + "-note"}>
                            Note
                        </FieldLabel>
                        <Textarea
                            id={id + "-note"}
                            aria-label="Column note"
                            className="min-h-16 max-h-32 resize-none overflow-y-auto border-border bg-background shadow-xs md:text-[13px]"
                            maxLength={TABLE_COLUMN_NOTE_MAX_LENGTH}
                            placeholder="Add a note…"
                            value={note}
                            onChange={(event) => setNote(event.currentTarget.value)}
                            onKeyDown={(event) => {
                                // Enter saves like the other fields; Shift+Enter starts a new line.
                                if (
                                    event.key === "Enter" &&
                                    !event.shiftKey &&
                                    !event.nativeEvent.isComposing
                                ) {
                                    event.preventDefault();
                                    event.currentTarget.form?.requestSubmit();
                                }
                            }}
                        />
                    </Field>
                    <div className="flex items-center justify-end gap-2 pt-1">
                        {onRemove && (
                            <Button
                                type="button"
                                aria-label="Delete column"
                                size="icon"
                                variant="ghost"
                                className="mr-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => {
                                    setOpen(false);
                                    onRemove();
                                }}
                            >
                                <Trash2 />
                            </Button>
                        )}
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={!name.trim()}>
                            {column ? "Save" : action}
                        </Button>
                    </div>
                </form>
            </PopoverContent>
        </Popover>
    );
}
