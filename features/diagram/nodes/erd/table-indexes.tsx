import { useState, type RefObject } from "react";
import { ListTree, Pencil, Plus, X } from "lucide-react";
import { nanoid } from "nanoid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { DbTable } from "./table-model";
import type { TableIndex } from "./constraints";
import { inspectorSwitchClassName } from "../../components/editor-inspector-controls";
import { RemoveButton } from "../../components/constraint-controls";

type Part = TableIndex["parts"][number];

function partName(part: Part, table: DbTable) {
    return (
        part.expression ?? table.columns.find((c) => c.id === part.column)?.name ?? "Missing column"
    );
}

function IndexForm({
    table,
    index,
    onSave,
    onCancel,
}: {
    table: DbTable;
    index?: TableIndex;
    onSave: (item: TableIndex) => void;
    onCancel: () => void;
}) {
    const [name, setName] = useState(index?.name ?? "");
    const [unique, setUnique] = useState(!!index && index.kind !== "Index");
    const [parts, setParts] = useState<Part[]>(index?.parts ?? []);
    const selected = parts.filter((p) => p.expression === undefined).map((p) => p.column);
    const missing = selected.some((id) => !table.columns.some((c) => c.id === id));
    const valid = !!name.trim() && parts.length > 0 && !missing;
    return (
        <form
            className="grid gap-4"
            onSubmit={(event) => {
                event.preventDefault();
                if (!valid) return;
                onSave({
                    ...index,
                    id: index?.id ?? nanoid(),
                    name: name.trim(),
                    parts,
                    kind: unique
                        ? index?.kind === "Unique constraint"
                            ? "Unique constraint"
                            : "Unique index"
                        : "Index",
                });
            }}
        >
            <label className="grid gap-1.5 text-xs font-medium">
                Index name
                <Input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="idx_users_email"
                />
            </label>
            <div className="grid min-w-0 gap-2">
                <span className="text-xs font-medium">Columns</span>
                <Select
                    multiple
                    value={selected}
                    onValueChange={(ids) => {
                        // Preserve ordering and any advanced parts from older diagrams.
                        const kept = parts.filter(
                            (p) => p.expression !== undefined || ids.includes(p.column),
                        );
                        const added = ids
                            .filter((id) => !selected.includes(id))
                            .map((column) => ({ column, direction: "ASC" as const }));
                        setParts([...kept, ...added]);
                    }}
                >
                    <SelectTrigger
                        aria-label="Index columns"
                        className="w-full border-border shadow-xs"
                    >
                        <span className="text-muted-foreground">Select columns</span>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                        {table.columns.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                                {c.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {parts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {parts.map((part, i) => (
                            <span
                                key={i}
                                className="flex max-w-full items-center gap-1 rounded-md bg-muted py-0.5 pr-1 pl-2 font-mono text-xs"
                            >
                                <span className="truncate">{partName(part, table)}</span>
                                {part.expression === undefined && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        aria-label={"Remove " + partName(part, table)}
                                        onClick={() => setParts(parts.filter((_, j) => j !== i))}
                                    >
                                        <X />
                                    </Button>
                                )}
                            </span>
                        ))}
                    </div>
                )}
            </div>
            <label className="flex items-center justify-between text-sm font-medium">
                Unique
                <Switch
                    className={inspectorSwitchClassName}
                    checked={unique}
                    onCheckedChange={setUnique}
                />
            </label>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" disabled={!valid}>
                    Save
                </Button>
            </div>
        </form>
    );
}

type View = { mode: "list" } | { mode: "create" } | { mode: "edit"; item: TableIndex };
export function TableIndexes({
    anchor,
    table,
    onChange,
}: {
    anchor: RefObject<HTMLElement | null>;
    table: DbTable;
    onChange: (table: DbTable) => void;
}) {
    const [open, setOpen] = useState(false);
    const [view, setView] = useState<View>({ mode: "list" });
    const indexes = table.indexes ?? [];
    function showList() {
        setView({ mode: "list" });
    }
    function save(item: TableIndex) {
        onChange({
            ...table,
            indexes:
                view.mode === "edit"
                    ? indexes.map((i) => (i.id === item.id ? item : i))
                    : [...indexes, item],
        });
        showList();
    }
    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                if (next) showList();
                setOpen(next);
            }}
        >
            <PopoverTrigger
                render={
                    <Button
                        data-node-export-exclude
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        className="nodrag nopan text-primary"
                        title="Manage indexes"
                        aria-label="Manage indexes"
                    >
                        <ListTree />
                    </Button>
                }
            />
            <PopoverContent
                anchor={anchor}
                side="right"
                sideOffset={16}
                className="nodrag nopan nowheel w-80 max-w-[calc(100vw-2rem)] max-h-[min(80dvh,var(--available-height))] overflow-y-auto gap-4 rounded-xl p-4 shadow-lg"
            >
                <div className="flex items-center justify-between">
                    <PopoverTitle className="flex items-center gap-2 text-sm font-semibold">
                        <ListTree className="size-4 text-primary" />
                        {view.mode === "list"
                            ? "Indexes"
                            : view.mode === "create"
                              ? "Create index"
                              : "Edit index"}
                    </PopoverTitle>
                    <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Close"
                        onClick={() => setOpen(false)}
                    >
                        <X />
                    </Button>
                </div>
                {view.mode === "list" ? (
                    <>
                        {!indexes.length ? (
                            <p className="text-xs text-muted-foreground">
                                {table.columns.length
                                    ? "No indexes yet."
                                    : "Add a column to create an index."}
                            </p>
                        ) : (
                            <div className="grid min-w-0 gap-2">
                                {indexes.map((item) => {
                                    const columns = item.parts
                                        .map((p) => partName(p, table))
                                        .join(", ");
                                    return (
                                        <div
                                            key={item.id}
                                            className="flex min-w-0 items-center rounded-lg border bg-background py-2 pr-1 pl-3 shadow-xs"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className="truncate text-sm font-medium"
                                                        title={item.name}
                                                    >
                                                        {item.name || "Unnamed index"}
                                                    </span>
                                                    {item.kind !== "Index" && (
                                                        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                                                            UNIQUE
                                                        </span>
                                                    )}
                                                </div>
                                                <div
                                                    className="truncate font-mono text-xs text-muted-foreground"
                                                    title={columns}
                                                >
                                                    {columns}
                                                </div>
                                            </div>
                                            <Button
                                                size="icon-lg"
                                                variant="ghost"
                                                aria-label={"Edit index " + item.name}
                                                onClick={() => setView({ mode: "edit", item })}
                                            >
                                                <Pencil />
                                            </Button>
                                            <RemoveButton
                                                label={"Delete index " + item.name}
                                                remove={() =>
                                                    onChange({
                                                        ...table,
                                                        indexes: indexes.filter(
                                                            (i) => i.id !== item.id,
                                                        ),
                                                    })
                                                }
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <Button
                            variant="outline"
                            size="lg"
                            disabled={!table.columns.length}
                            onClick={() => setView({ mode: "create" })}
                        >
                            <Plus />
                            Add index
                        </Button>
                    </>
                ) : (
                    <IndexForm
                        table={table}
                        index={view.mode === "edit" ? view.item : undefined}
                        onSave={save}
                        onCancel={showList}
                    />
                )}
            </PopoverContent>
        </Popover>
    );
}
