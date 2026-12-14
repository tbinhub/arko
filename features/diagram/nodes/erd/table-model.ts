import { indexSchema, checkSchema, generationModes } from "./constraints";
import { nanoid } from "nanoid";
import { z } from "zod";

export const TABLE_COLUMN_NAME_MAX_LENGTH = 64;
export const TABLE_COLUMN_TYPE_MAX_LENGTH = 48;
export const TABLE_COLUMN_DEFAULT_MAX_LENGTH = 80;
export const TABLE_COLUMN_NOTE_MAX_LENGTH = 240;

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
    generation: z.enum(generationModes).optional(),
    generationValue: z.string().optional(),
    primaryKey: z.boolean().optional(),
    inferredForeignKey: z.boolean().optional(),
    foreignKey: z.boolean().optional(),
    notNull: z.boolean().optional(),
    unique: z.boolean().optional(),
    defaultValue: z.string().trim().max(TABLE_COLUMN_DEFAULT_MAX_LENGTH).optional(),
    note: z.string().trim().max(TABLE_COLUMN_NOTE_MAX_LENGTH).optional(),
});

export const dbTableSchema = z.object({
    collapsedFromHeight: z.number().positive().optional(),
    columns: z.array(columnSchema),
    indexes: z.array(indexSchema).optional(),
    checks: z.array(checkSchema).optional(),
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
    let width = Math.max(240, 88 + title.length * 10);
    if (table.collapsedFromHeight === undefined) {
        for (const column of table.columns) {
            width = Math.max(
                width,
                72 +
                    (column.name.length + column.type.length) * 7.5 +
                    columnTags(column).length * 26 +
                    (column.primaryKey && column.foreignKey ? 14 : 0) +
                    (column.note ? 18 : 0),
            );
        }
    }
    return Math.min(Math.ceil(width / 2) * 2, 640);
}

/** Short tags shown after a column's type; a primary key is already not null and unique. */
export function columnTags(column: TableColumn) {
    return [
        column.notNull && !column.primaryKey && "NN",
        column.unique && !column.primaryKey && "UQ",
    ].filter((tag): tag is string => Boolean(tag));
}

/** The flags a column line can end with, by their short word, and how each reads. */
export const columnFlagWords = [
    { word: "pk", key: "primaryKey", label: "primary key" },
    { word: "fk", key: "foreignKey", label: "foreign key" },
    { word: "nn", key: "notNull", label: "not null" },
    { word: "uq", key: "unique", label: "unique" },
] as const;
type ColumnFlag = (typeof columnFlagWords)[number]["key"];
/** Every word read as a flag: the short ones and the spelled-out ones people type instead. */
const flagAliases: Record<string, ColumnFlag> = {
    pk: "primaryKey",
    primary: "primaryKey",
    fk: "foreignKey",
    foreign: "foreignKey",
    ref: "foreignKey",
    nn: "notNull",
    notnull: "notNull",
    "not-null": "notNull",
    required: "notNull",
    uq: "unique",
    unique: "unique",
};

/**
 * Reads a column typed in one line, the way schema DSLs such as DBML write it:
 * "email varchar(255) nn uq" is a not null, unique email column. The first word is the name,
 * trailing pk / fk / nn / uq words are flags and everything between is the type. The flags may
 * also be spelled out: primary, foreign or ref, notnull or required, unique.
 * Returns null without a name.
 */
export function parseColumnInput(text: string): Omit<TableColumn, "id"> | null {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const name = words.shift();
    if (!name) return null;
    const column: Omit<TableColumn, "id"> = {
        name: name.slice(0, TABLE_COLUMN_NAME_MAX_LENGTH),
        type: "",
    };
    while (words.length && Object.hasOwn(flagAliases, words.at(-1)!.toLowerCase())) {
        column[flagAliases[words.pop()!.toLowerCase()]] = true;
    }
    column.type = words.join(" ").slice(0, TABLE_COLUMN_TYPE_MAX_LENGTH) || "varchar(255)";
    return column;
}

/** The one-line form of a column, read back by `parseColumnInput`. */
export function formatColumnInput(column: TableColumn) {
    const flags = columnFlagWords.filter(({ key }) => column[key]).map(({ word }) => word);
    return [column.name, column.type, ...flags].filter(Boolean).join(" ");
}

/**
 * Crow's foot ends for a connection between two columns. The referencing side is the column
 * marked as a foreign key, else the one without a primary or unique key, else the column dragged
 * from. It is "many" unless it is unique on its own; a primary key that also references another
 * table is part of a composite key, so it stays "many". The referenced side is exactly one when
 * the foreign key is required and zero or one otherwise. Two plain keys make a one-to-one link.
 */
export function inferColumnRelationship(source: TableColumn, target: TableColumn) {
    const isKey = (column: TableColumn) => Boolean(column.primaryKey || column.unique);
    let side: "source" | "target" | null;
    if (Boolean(source.foreignKey) !== Boolean(target.foreignKey)) {
        side = source.foreignKey ? "source" : "target";
    } else if (isKey(source) !== isKey(target)) {
        side = isKey(source) ? "target" : "source";
    } else {
        side = isKey(source) ? null : "source";
    }
    if (!side) return { startMarker: "crow-one", endMarker: "crow-one", foreignKey: null } as const;
    const foreignKey = side === "source" ? source : target;
    const one = foreignKey.notNull || foreignKey.primaryKey ? "crow-one" : "crow-zero-one";
    const many = foreignKey.unique ? "crow-zero-one" : "crow-zero-many";
    return side === "source"
        ? ({ startMarker: many, endMarker: one, foreignKey: "source" } as const)
        : ({ startMarker: one, endMarker: many, foreignKey: "target" } as const);
}
