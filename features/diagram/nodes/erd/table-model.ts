import { nanoid } from "nanoid";
import { z } from "zod";

export const TABLE_COLUMN_NAME_MAX_LENGTH = 64;
export const TABLE_COLUMN_TYPE_MAX_LENGTH = 48;

/** Common SQL types offered in the column editor; any other type can still be typed by hand. */
export const columnTypeGroups = [
    { label: "Identity", types: ["uuid", "serial", "bigserial"] },
    { label: "Text", types: ["text", "varchar(255)", "char(1)"] },
    { label: "Number", types: ["int", "bigint", "smallint", "decimal(10,2)", "float", "double"] },
    { label: "Date & time", types: ["date", "time", "timestamp", "timestamptz", "interval"] },
    { label: "Other", types: ["boolean", "json", "jsonb", "bytea", "enum"] },
] as const;

const columnSchema = z.object({
    // Connections hold on to a column by its id, so it survives renaming and reordering.
    id: z
        .string()
        .min(1)
        .max(40)
        .catch(() => createColumnId()),
    name: z.string().trim().min(1).max(TABLE_COLUMN_NAME_MAX_LENGTH),
    type: z.string().trim().max(TABLE_COLUMN_TYPE_MAX_LENGTH),
    primaryKey: z.boolean().optional(),
    foreignKey: z.boolean().optional(),
    notNull: z.boolean().optional(),
    unique: z.boolean().optional(),
});

export const dbTableSchema = z.object({
    collapsedFromHeight: z.number().positive().optional(),
    columns: z.array(columnSchema),
});

export type DbTable = z.infer<typeof dbTableSchema>;
export type TableColumn = z.infer<typeof columnSchema>;
export type ColumnSide = "left" | "right";

export function createColumnId() {
    return nanoid(10);
}

/** Every column has a connection point on each side of its row. */
export function columnHandleId(columnId: string, side: ColumnSide) {
    return `column:${columnId}:${side}`;
}

export function parseColumnHandle(handle: string | null | undefined) {
    const match = /^column:(.+):(left|right)$/.exec(handle ?? "");
    return match ? { columnId: match[1], side: match[2] as ColumnSide } : null;
}

/** Header, the "Columns" heading and one 28px row per column; a collapsed table is its header. */
export function tableHeight(table: DbTable) {
    if (table.collapsedFromHeight !== undefined) return 54;
    return 54 + 41 + 28 * table.columns.length;
}

export function tableWidth(table: DbTable, title = "") {
    let width = Math.max(280, 88 + title.length * 10);
    if (table.collapsedFromHeight === undefined) {
        for (const column of table.columns) {
            width = Math.max(width, 150 + (column.name.length + column.type.length) * 8);
        }
    }
    return Math.min(width, 640);
}

/** Short tags shown after a column's type; a primary key is already not null and unique. */
export function columnTags(column: TableColumn) {
    return [
        column.notNull && !column.primaryKey && "NN",
        column.unique && !column.primaryKey && "UQ",
    ].filter((tag): tag is string => Boolean(tag));
}
