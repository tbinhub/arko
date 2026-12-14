import { moveRow } from "../shared/move-row";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { Handle, Position } from "@xyflow/react";
import { KeyRound, Link2, MessageSquareText, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";

import { InlineRowInput, type InlineRowEnd } from "../shared/inline-row-input";
import { MemberGrip, type Drag } from "../shared/member-grip";
import { ColumnEditor } from "./column-editor";
import { TableIndexes } from "./table-indexes";
import {
    TABLE_COLUMN_NAME_MAX_LENGTH,
    TABLE_COLUMN_TYPE_MAX_LENGTH,
    columnHandleId,
    columnTags,
    createColumnId,
    formatColumnInput,
    parseColumnHandle,
    parseColumnInput,
    type DbTable,
    type TableColumn,
} from "./table-model";

/** Longest line the inline editor takes: a name, a type and the four flags. */
const COLUMN_INPUT_MAX_LENGTH = TABLE_COLUMN_NAME_MAX_LENGTH + TABLE_COLUMN_TYPE_MAX_LENGTH + 16;
const COLUMN_INPUT_PLACEHOLDER = "name type pk fk nn uq";

/**
 * Columns of this table at either end of a selected connection, so selecting a relationship
 * lights up the two columns it joins. Returned as one string to keep the selection stable.
 */
function useSelectedColumnIds(nodeId: string) {
    const ids = useDiagramStore((state) => {
        if (!state.selectedEdgeIds.length) return "";
        const selected = new Set(state.selectedEdgeIds);
        const columns: string[] = [];
        for (const edge of state.document.edges) {
            if (!selected.has(edge.id)) continue;
            if (edge.data.foreignKey) {
                for (const pair of edge.data.foreignKey.pairs) {
                    if (edge.source === nodeId) columns.push(pair.source);
                    if (edge.target === nodeId) columns.push(pair.target);
                }
                continue;
            }
            for (const [end, handle] of [
                [edge.source, edge.sourceHandle],
                [edge.target, edge.targetHandle],
            ] as const) {
                const column = end === nodeId ? parseColumnHandle(handle) : null;
                if (column) columns.push(column.columnId);
            }
        }
        return columns.join(" ");
    });
    return new Set(ids.split(" "));
}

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
    if (column.primaryKey && column.foreignKey)
        return (
            <span className="flex shrink-0 gap-0.5">
                <KeyRound className="size-3 text-amber-500" aria-label="Primary key" />
                <Link2 className="size-3 text-sky-500" aria-label="Foreign key" />
            </span>
        );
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
            {column.note && (
                <MessageSquareText aria-label="Has note" className="size-3 shrink-0 opacity-55" />
            )}
            <span className="ml-auto flex shrink-0 items-center gap-1.5 pl-2 group-hover/row:hidden group-has-[:focus-visible]/row:hidden">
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

/** Everything a row cannot fit: the full name and type, its default and its note. */
function columnDetails(column: TableColumn) {
    return [
        columnLabel(column),
        column.generation &&
            column.generation !== "none" &&
            [column.generation, column.generationValue].filter(Boolean).join(": "),
        column.defaultValue && `default: ${column.defaultValue}`,
        column.note,
    ]
        .filter(Boolean)
        .join("\n");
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
    const anchor = useRef<HTMLSpanElement>(null);
    const rowClass = "flex h-7 w-full min-w-0 items-center gap-2 font-mono text-xs";
    if (!editable) {
        return (
            <div title={columnDetails(column)} className={rowClass}>
                <ColumnContent column={column} />
            </div>
        );
    }

    return (
        <div
            className={cn(
                "nodrag nopan group/row relative flex h-7 items-center rounded-md hover:bg-current/5 has-[[aria-expanded=true]]:bg-primary/10",
                targeted && "bg-primary/10 ring-1 ring-primary/40",
            )}
        >
            <span
                ref={anchor}
                aria-hidden
                className="pointer-events-none absolute inset-y-0"
                style={{ insetInline: -SECTION_PADDING }}
            />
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
                <TooltipContent className="max-w-72 font-mono whitespace-pre-line wrap-anywhere">
                    {columnDetails(column)}
                </TooltipContent>
            </Tooltip>
            <ColumnEditor
                anchor={anchor}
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
    anchor,
    nodeId,
    table,
    editable,
    borderWidth,
    onChange,
}: {
    anchor: RefObject<HTMLElement | null>;
    nodeId: string;
    table: DbTable;
    editable: boolean;
    /** Width of the table frame, so column handles sit on it like the node's own handles. */
    borderWidth: number;
    onChange: (table: DbTable) => void;
}) {
    // A row index being edited inline, or "new" while a column is typed in at the end.
    const [editing, setEditing] = useState<number | "new" | null>(null);
    // Remounts the new-column field after each added column, so it starts empty again.
    const [newRow, setNewRow] = useState(0);
    const [drag, setDrag] = useState<Drag | null>(null);
    const highlighted = useSelectedColumnIds(nodeId);
    const columns = table.columns;
    const update = (next: TableColumn[]) => onChange({ ...table, columns: next });
    const move = (from: number, to: number) => {
        const next = moveRow(columns, from, to);
        if (next !== columns) update(next);
    };
    const active = editable ? editing : null;

    function endNewRow(end: InlineRowEnd, value: string) {
        const draft = end === "escape" ? null : parseColumnInput(value);
        if (draft) update([...columns, { ...draft, id: createColumnId() }]);
        // Enter or Tab on a typed column opens the next one, like adding rows in a spreadsheet.
        if (draft && (end === "enter" || end === "tab")) setNewRow((key) => key + 1);
        else setEditing(null);
    }

    function endRowEdit(index: number, end: InlineRowEnd, value: string) {
        const column = columns[index];
        const draft = end === "escape" ? null : parseColumnInput(value);
        if (draft && value.trim() !== formatColumnInput(column)) {
            // The line holds the name, type and flags; the default and the note stay.
            const { defaultValue, note } = column;
            const next: TableColumn = {
                ...draft,
                id: column.id,
                inferredForeignKey: column.inferredForeignKey,
                generation: column.generation,
                generationValue: column.generationValue,
            };
            if (defaultValue) next.defaultValue = defaultValue;
            if (note) next.note = note;
            update(columns.map((item, i) => (i === index ? next : item)));
        }
        const step = end === "tab" ? 1 : end === "back-tab" ? -1 : 0;
        const target = index + step;
        setEditing(step && target >= 0 && target < columns.length ? target : null);
    }

    function renderRow(column: TableColumn, index: number) {
        if (active === index) {
            return (
                <InlineRowInput
                    label="Inline column"
                    defaultValue={formatColumnInput(column)}
                    placeholder={COLUMN_INPUT_PLACEHOLDER}
                    maxLength={COLUMN_INPUT_MAX_LENGTH}
                    onEnd={(end, value) => endRowEdit(index, end, value)}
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
            {active === "new" ? (
                // The new row is typed where the section heading sits, so the frame keeps its size
                // until the row is added.
                <div className="flex h-8 items-center">
                    <InlineRowInput
                        key={newRow}
                        label="New column"
                        placeholder={COLUMN_INPUT_PLACEHOLDER}
                        maxLength={COLUMN_INPUT_MAX_LENGTH}
                        onEnd={endNewRow}
                    />
                </div>
            ) : (
                <div className="flex h-8 items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-wider uppercase opacity-65">
                        Columns
                    </span>
                    {editable && (
                        <div className="nodrag nopan flex items-center gap-1.5">
                            <TableIndexes anchor={anchor} table={table} onChange={onChange} />
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            data-node-export-exclude
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            aria-label="Add column"
                                            className="nodrag nopan text-primary"
                                            onClick={() => setEditing("new")}
                                        />
                                    }
                                >
                                    <Plus />
                                </TooltipTrigger>
                                <TooltipContent side="bottom">
                                    Add column, e.g.{" "}
                                    <span className="font-mono">email text nn uq</span>
                                </TooltipContent>
                            </Tooltip>
                        </div>
                    )}
                </div>
            )}
            {columns.map((column, index) => (
                <div
                    key={column.id}
                    data-column-id={column.id}
                    data-highlighted={highlighted.has(column.id) || undefined}
                    className={cn(
                        "group/column relative rounded-md transition-colors",
                        highlighted.has(column.id) && "bg-primary/12 ring-1 ring-primary/35",
                    )}
                >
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
