import { PreviewStructure, previewBackgroundClassName, previewBox } from "./structure-preview";

// The schema template in miniature, in a 520 x 280 viewBox: six tables in one row, each line
// straight between two level key rows. In an 80-high box the first two rows sit 28.9 and 42.2
// below its top, so a table moves by whole rows of 13.3 to line its key up.
const TOP = 86;
const ROW = 13.3;
const tables = [
    { x: 18, rows: 0, keyRows: 1, widths: [0.35, 0.6, 0.7, 0.5] },
    { x: 102, rows: 1, keyRows: 1, widths: [0.35, 0.75, 0.6, 0.7] },
    { x: 186, rows: 0, keyRows: 1, widths: [0.35, 0.6, 0.7, 0.5] },
    { x: 270, rows: 0, keyRows: 2, widths: [0.6, 0.7, 0.5, 0.65] },
    { x: 354, rows: 1, keyRows: 1, widths: [0.35, 0.7, 0.75, 0.6] },
    { x: 438, rows: 2, keyRows: 1, widths: [0.35, 0.6, 0.55, 0.7] },
] as const;
const WIDTH = 64;
const rowY = (table: number, row: number) => TOP + tables[table].rows * ROW + 28.9 + row * ROW;

/** Each line from the right edge of one table to the left edge of the next, at one height. */
const lines = [
    // addresses.user_id -> users.id
    { from: 0, y: rowY(0, 1), left: "many", right: "one" },
    // users.id <- orders.user_id
    { from: 1, y: rowY(1, 0), left: "one", right: "many" },
    // orders.id <- order_items.order_id
    { from: 2, y: rowY(2, 0), left: "one", right: "many" },
    // order_items.product_id -> products.id
    { from: 3, y: rowY(3, 1), left: "many", right: "one" },
    // products.category_id -> categories.id
    { from: 4, y: rowY(4, 1), left: "many", right: "one" },
] as const;

/** Crow's foot "many" end meeting a table at (x, y), opening toward it. */
function Many({ x, y, toward }: { x: number; y: number; toward: 1 | -1 }) {
    const back = x - toward * 9;
    return <path d={`M${back} ${y}L${x} ${y - 4}M${back} ${y}L${x} ${y + 4}`} />;
}

/** Crow's foot "one" end: a bar across the line just before the table. */
function One({ x, y, toward }: { x: number; y: number; toward: 1 | -1 }) {
    const bar = x - toward * 5;
    return <path d={`M${bar} ${y - 4}V${y + 4}`} />;
}

export function ErdTemplatePreview() {
    return (
        <div className={previewBackgroundClassName}>
            <div className="absolute -top-28 -left-24 size-72 rounded-full bg-sky-400/12 blur-3xl" />
            <div className="absolute -right-20 -bottom-32 size-72 rounded-full bg-amber-400/12 blur-3xl" />
            <svg
                aria-hidden="true"
                className="absolute inset-0 size-full text-slate-400"
                viewBox="0 0 520 280"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                preserveAspectRatio="none"
            >
                {lines.map(({ from, y, left, right }) => {
                    const start = tables[from].x + WIDTH;
                    const end = tables[from + 1].x;
                    const Left = left === "many" ? Many : One;
                    const Right = right === "many" ? Many : One;
                    return (
                        <g key={from}>
                            <path d={`M${start} ${y}H${end}`} />
                            <Left x={start} y={y} toward={-1} />
                            <Right x={end} y={y} toward={1} />
                        </g>
                    );
                })}
            </svg>

            {tables.map((table) => (
                <PreviewStructure
                    key={table.x}
                    style={previewBox(table.x, TOP + table.rows * ROW, WIDTH, 80)}
                    tone="slate"
                    keyRows={table.keyRows}
                    sections={[table.widths]}
                />
            ))}
        </div>
    );
}
