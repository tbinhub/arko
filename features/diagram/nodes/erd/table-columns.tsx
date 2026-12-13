import { useState, type ReactNode } from "react";
import { Handle, Position } from "@xyflow/react";
import { KeyRound, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { moveRow } from "../uml/class-model";
import { MemberGrip, type Drag } from "../uml/member-grip";
import { ColumnEditor } from "./column-editor";
import {
    TABLE_COLUMN_NAME_MAX_LENGTH,
    columnHandleId,
    columnTags,
    createColumnId,
    type DbTable,
    type TableColumn,
} from "./table-model";

/** Horizontal padding of the columns section: a row's handles sit this far out, on the frame. */
const SECTION_PADDING = 12;

/**
 * A column's two connection points, on the table frame level with its row. They show while the
 * row is hovered, like a node's own handles, and step aside while the table is being edited.
 */
function ColumnHandles({
    columnId,
    frameOffset,
    hidden,
}: {
    columnId: string;
    frameOffset: number;
    hidden: boolean;
}) {
    return (["left", "right"] as const).map((side) => (
        <Handle
            key={side}
            id={columnHandleId(columnId, side)}
            type="source"
            position={side === "left" ? Position.Left : Position.Right}
            style={{ [side]: -frameOffset }}
            className={cn(
                "z-1 size-2.5! border-2! border-background! bg-primary! opacity-0 transition-opacity",
                hidden ? "pointer-events-none! opacity-0!" : "group-hover/column:opacity-100",
            )}
        />
    ));
}

/**
 * A folded table keeps every column's connection points, stacked out of sight at its header, so
 * connections to columns follow the table instead of losing their end.
 */
export function CollapsedColumnHandles({
    table,
    borderWidth,
}: {
    table: DbTable;
    borderWidth: number;
}) {
    return table.columns.map((column) => (
        <div key={column.id} className="pointer-events-none absolute inset-x-0 top-0 h-full">
            <ColumnHandles columnId={column.id} frameOffset={borderWidth} hidden />
        </div>
    ));
}

/** Key marker in front of a column: a key for a primary key, a link for a foreign key. */
function KeyMark({ column }: { column: TableColumn }) {
    if (column.primaryKey) {
        return <KeyRound aria-label="Primary key" className="size-3.5 shrink-0 text-amber-500" />;
    }
    if (column.foreignKey) {
        return <Link2 aria-label="Foreign key" className="size-3.5 shrink-0 text-sky-500" />;
    }
    return <span className="size-3.5 shrink-0" />;
}

function ColumnContent({ column }: { column: TableColumn }) {
    const tags = columnTags(column);
    return (
        <>
            <KeyMark column={column} />
            <span className={cn("truncate", column.primaryKey && "font-semibold")}>
                {column.name}
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-1.5 pl-2">
                <span className="truncate opacity-65">{column.type}</span>
                {tags.map((tag) => (
                    <span
                        key={tag}
                        className="rounded-sm bg-current/10 px-1 text-[10px] leading-4 font-semibold opacity-75"
                    >
                        {tag}
                    </span>
                ))}
            </span>
        </>
    );
}

function columnLabel(column: TableColumn) {
    return [column.name, column.type].filter(Boolean).join(" ");
}

function ColumnRow({
    column,
    editable,
    targeted,
    grip,
    onEdit,
    onSave,
    onRemove,
}: {
    column: TableColumn;
    editable: boolean;
    targeted: boolean;
    grip: ReactNode;
    onEdit: () => void;
    onSave: (column: TableColumn) => void;
    onRemove: () => void;
}) {
    const rowClass = "flex h-7 w-full min-w-0 items-center gap-2 font-mono text-xs";
    if (!editable) {
        return (
            <div title={columnLabel(column)} className={rowClass}>
                <ColumnContent column={column} />
            </div>
        );
    }

    return (
        <div
            className={cn(
                "nodrag nopan group/row relative flex h-7 items-center rounded-md hover:bg-current/5",
                targeted && "bg-primary/10 ring-1 ring-primary/40",
            )}
        >
            {grip}
            <Tooltip>
                <TooltipTrigger
                    delay={500}
                    render={
                        <Button
                            variant="ghost"
                            className={cn(
                                rowClass,
                                "justify-start border-0 px-0 font-normal group-hover/row:pr-16 active:not-aria-[haspopup]:translate-y-0",
                            )}
                            onDoubleClick={(event) => {
                                event.stopPropagation();
                                onEdit();
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") onEdit();
                            }}
                        >
                            <ColumnContent column={column} />
                        </Button>
                    }
                />
                <TooltipContent className="font-mono wrap-anywhere">
                    {columnLabel(column)}
                </TooltipContent>
            </Tooltip>
            <ColumnEditor
                column={column}
                trigger={
                    <Button
                        variant="ghost"
                        data-node-export-exclude
                        size="icon-xs"
                        aria-label={`Edit column ${column.name}`}
                        className="absolute right-6 opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
                    >
                        <Pencil />
                    </Button>
                }
                onSave={(draft) => onSave({ ...draft, id: column.id })}
                onRemove={onRemove}
            />
            <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                data-node-export-exclude
                aria-label={`Delete column ${column.name}`}
                className="absolute right-0 opacity-0 group-hover/row:opacity-100 hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100"
                onClick={(event) => {
                    event.stopPropagation();
                    onRemove();
                }}
            >
                <Trash2 />
            </Button>
        </div>
    );
}

export function TableColumns({
    table,
    editable,
    borderWidth,
    onChange,
}: {
    table: DbTable;
    editable: boolean;
    /** Width of the table frame, so column handles sit on it like the node's own handles. */
    borderWidth: number;
    onChange: (table: DbTable) => void;
}) {
    const [editing, setEditing] = useState<number | null>(null);
    const [drag, setDrag] = useState<Drag | null>(null);
    const columns = table.columns;
    const update = (next: TableColumn[]) => onChange({ ...table, columns: next });
    const move = (from: number, to: number) => {
        const next = moveRow(columns, from, to);
        if (next !== columns) update(next);
    };

    function renderRow(column: TableColumn, index: number) {
        if (editable && editing === index) {
            const commit = (value: string) => {
                const name = value.trim();
                if (name && name !== column.name) {
                    update(columns.map((item, i) => (i === index ? { ...item, name } : item)));
                }
            };
            return (
                <Input
                    autoFocus
                    aria-label="Inline column name"
                    defaultValue={column.name}
                    className="nodrag nopan h-7 font-mono text-xs"
                    maxLength={TABLE_COLUMN_NAME_MAX_LENGTH}
                    onFocus={(event) => event.currentTarget.select()}
                    onBlur={(event) => {
                        if (event.currentTarget.dataset.handled) return;
                        commit(event.currentTarget.value);
                        setEditing(null);
                    }}
                    onKeyDown={(event) => {
                        if (
                            event.nativeEvent.isComposing ||
                            !["Enter", "Escape", "Tab"].includes(event.key)
                        ) {
                            return;
                        }
                        event.preventDefault();
                        event.stopPropagation();
                        const input = event.currentTarget;
                        input.dataset.handled = "true";
                        if (event.key === "Escape") {
                            setEditing(null);
                            return;
                        }
                        commit(input.value);
                        if (event.key === "Tab") {
                            const next = index + (event.shiftKey ? -1 : 1);
                            setEditing(next >= 0 && next < columns.length ? next : null);
                        } else {
                            setEditing(null);
                        }
                    }}
                />
            );
        }

        return (
            <ColumnRow
                column={column}
                editable={editable}
                targeted={drag?.to === index}
                grip={
                    <MemberGrip
                        label={`Move column ${column.name}`}
                        section="columns"
                        index={index}
                        count={columns.length}
                        drag={drag}
                        setDrag={setDrag}
                        move={move}
                    />
                }
                onEdit={() => setEditing(index)}
                onSave={(next) => update(columns.map((item, i) => (i === index ? next : item)))}
                onRemove={() => update(columns.filter((_, i) => i !== index))}
            />
        );
    }

    return (
        <section
            className="grow border-t border-current/15 py-1 select-none"
            style={{ paddingInline: SECTION_PADDING }}
        >
            <div className="flex h-8 items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wider uppercase opacity-65">
                    Columns
                </span>
                {editable && (
                    <ColumnEditor
                        trigger={
                            <Button
                                data-node-export-exclude
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label="Add column"
                                className="nodrag nopan text-primary"
                            >
                                <Plus />
                            </Button>
                        }
                        onSave={(draft) => update([...columns, { ...draft, id: createColumnId() }])}
                    />
                )}
            </div>
            {columns.map((column, index) => (
                <div key={column.id} data-column-id={column.id} className="group/column relative">
                    <ColumnHandles
                        columnId={column.id}
                        frameOffset={SECTION_PADDING + borderWidth}
                        hidden={editable}
                    />
                    {renderRow(column, index)}
                </div>
            ))}
        </section>
    );
}
