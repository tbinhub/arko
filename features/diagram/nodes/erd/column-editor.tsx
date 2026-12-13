import { useState, type ReactElement } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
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
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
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
function ColumnTypeInput({ value, onChange }: { value: string; onChange: (type: string) => void }) {
    return (
        <InputGroup className="bg-background">
            <InputGroupInput
                aria-label="Column type"
                className="font-mono text-xs"
                maxLength={TABLE_COLUMN_TYPE_MAX_LENGTH}
                placeholder="varchar(255)"
                value={value}
                onChange={(event) => onChange(event.currentTarget.value)}
            />
            <InputGroupAddon align="inline-end" className="pr-1">
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label="Choose column type"
                            />
                        }
                    >
                        <ChevronDown />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="nodrag nopan nowheel max-h-72 w-44">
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
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuGroup>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            </InputGroupAddon>
        </InputGroup>
    );
}

export function ColumnEditor({
    column,
    trigger,
    onSave,
    onRemove,
}: {
    column?: TableColumn;
    trigger: ReactElement;
    onSave: (column: ColumnDraft) => void;
    onRemove?: () => void;
}) {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    const [type, setType] = useState("");
    const [defaultValue, setDefaultValue] = useState("");
    const [note, setNote] = useState("");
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
                side="right"
                sideOffset={12}
                className="nodrag nopan nowheel w-72 gap-3 p-4"
            >
                <PopoverTitle>{action}</PopoverTitle>
                <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (!name.trim()) return;
                        const next: ColumnDraft = { name: name.trim(), type: type.trim() };
                        for (const { key } of flags) if (checked[key]) next[key] = true;
                        if (defaultValue.trim()) next.defaultValue = defaultValue.trim();
                        if (note.trim()) next.note = note.trim();
                        onSave(next);
                        setOpen(false);
                    }}
                >
                    <Input
                        autoFocus
                        aria-label="Column name"
                        className="font-mono text-xs"
                        maxLength={TABLE_COLUMN_NAME_MAX_LENGTH}
                        placeholder="user_id"
                        value={name}
                        onChange={(event) => setName(event.currentTarget.value)}
                    />
                    <ColumnTypeInput value={type} onChange={setType} />
                    <div className="grid grid-cols-4 gap-2">
                        {flags.map(({ key, short, label }) => (
                            <Tooltip key={key}>
                                <TooltipTrigger
                                    render={
                                        <Toggle
                                            variant="outline"
                                            size="sm"
                                            aria-label={label}
                                            pressed={checked[key]}
                                            onPressedChange={(pressed) =>
                                                setChecked((current) => ({
                                                    ...current,
                                                    [key]: pressed,
                                                }))
                                            }
                                            className="w-full font-mono text-xs"
                                        />
                                    }
                                >
                                    {short}
                                </TooltipTrigger>
                                <TooltipContent side="bottom">{label}</TooltipContent>
                            </Tooltip>
                        ))}
                    </div>
                    <Input
                        aria-label="Default value"
                        className="font-mono text-xs"
                        maxLength={TABLE_COLUMN_DEFAULT_MAX_LENGTH}
                        placeholder="Default, e.g. now()"
                        value={defaultValue}
                        onChange={(event) => setDefaultValue(event.currentTarget.value)}
                    />
                    <Textarea
                        aria-label="Column note"
                        className="min-h-16 text-xs"
                        maxLength={TABLE_COLUMN_NOTE_MAX_LENGTH}
                        placeholder="Note"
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
                    <div className="flex items-center justify-end gap-2">
                        {onRemove && (
                            <Button
                                type="button"
                                aria-label="Delete column"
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
                        <Button type="submit" size="sm" disabled={!name.trim()}>
                            {column ? "Save" : action}
                        </Button>
                    </div>
                </form>
            </PopoverContent>
        </Popover>
    );
}
