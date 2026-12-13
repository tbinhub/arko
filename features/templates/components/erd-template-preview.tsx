import { PreviewStructure, previewBackgroundClassName, previewBox } from "./structure-preview";

// The schema template in miniature, in a 520 x 280 viewBox: four tables in a row joined by
// straight lines between level key rows, and two side tables on mirrored curves.
const lines = [
    "M108 67H148",
    "M240 51H280",
    "M372 67H412",
    "M16 67C-20 67 20 211 56 211",
    "M504 83C540 83 500 211 464 211",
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
                {lines.map((d) => (
                    <path key={d} d={d} />
                ))}
                <One x={108} y={67} toward={-1} />
                <Many x={148} y={67} toward={1} />
                <One x={240} y={51} toward={-1} />
                <Many x={280} y={51} toward={1} />
                <Many x={372} y={67} toward={-1} />
                <One x={412} y={67} toward={1} />
            </svg>

            <PreviewStructure
                style={previewBox(16, 42, 92, 80)}
                tone="slate"
                keyRows={1}
                sections={[[0.35, 0.75, 0.6, 0.7]]}
            />
            <PreviewStructure
                style={previewBox(148, 26, 92, 80)}
                tone="slate"
                keyRows={1}
                sections={[[0.35, 0.6, 0.7, 0.5]]}
            />
            <PreviewStructure
                style={previewBox(280, 26, 92, 80)}
                tone="slate"
                keyRows={2}
                sections={[[0.6, 0.7, 0.5, 0.65]]}
            />
            <PreviewStructure
                style={previewBox(412, 42, 92, 80)}
                tone="slate"
                keyRows={1}
                sections={[[0.35, 0.7, 0.75, 0.6]]}
            />
            <PreviewStructure
                style={previewBox(56, 170, 92, 80)}
                tone="slate"
                keyRows={1}
                sections={[[0.35, 0.6, 0.7, 0.5]]}
            />
            <PreviewStructure
                style={previewBox(372, 170, 92, 80)}
                tone="slate"
                keyRows={1}
                sections={[[0.35, 0.6, 0.55, 0.7]]}
            />
        </div>
    );
}
