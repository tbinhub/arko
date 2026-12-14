import { PreviewStructure, previewBackgroundClassName, previewBox } from "./structure-preview";

const tables = [
    { x: 48, y: 60, keyRows: 1, widths: [0.35, 0.6, 0.7, 0.5] },
    { x: 212, y: 24, keyRows: 1, widths: [0.35, 0.75, 0.6, 0.7] },
    { x: 376, y: 60, keyRows: 1, widths: [0.35, 0.6, 0.7, 0.5] },
    { x: 376, y: 152, keyRows: 2, widths: [0.6, 0.7, 0.5, 0.65] },
    { x: 212, y: 188, keyRows: 1, widths: [0.35, 0.7, 0.75, 0.6] },
    { x: 48, y: 152, keyRows: 1, widths: [0.35, 0.6, 0.55, 0.7] },
] as const;

const lines = [
    { x: 144, y: 96, end: 49, left: Many, right: One },
    { x: 308, y: 49, end: 96, left: One, right: Many },
    { x: 144, y: 177, end: 224, left: One, right: Many },
    { x: 308, y: 213, end: 188, left: One, right: Many },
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
                {lines.map(({ x, y, end, left: Left, right: Right }) => {
                    const radius = Math.sign(end - y) * 8;
                    return (
                        <g key={y}>
                            <path
                                d={`M${x} ${y}h26q8 0 8 ${radius}V${end - radius}q0 ${radius} 8 ${radius}h26`}
                            />
                            <Left x={x} y={y} toward={-1} />
                            <Right x={x + 68} y={end} toward={1} />
                        </g>
                    );
                })}
                <path d="M472 85h18q10 0 10 10v72q0 10 -10 10h-18" />
                <One x={472} y={85} toward={-1} />
                <Many x={472} y={177} toward={-1} />
            </svg>

            {tables.map((table) => (
                <PreviewStructure
                    key={table.y + "-" + table.x}
                    style={previewBox(table.x, table.y, 96, 68)}
                    tone="slate"
                    keyRows={table.keyRows}
                    sections={[table.widths]}
                />
            ))}
        </div>
    );
}
