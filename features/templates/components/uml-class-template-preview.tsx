import { PreviewStructure, previewBackgroundClassName, previewBox } from "./structure-preview";

// The class template in miniature, in a 520 x 280 viewBox: an abstract parent with two
// subclasses on mirrored elbows, and the order row joined by straight lines.
const lines = [
    { d: "M110 88V52Q110 44 118 44H207", dashed: false },
    { d: "M410 88V52Q410 44 402 44H313", dashed: false },
    { d: "M110 140V164", dashed: false },
    { d: "M410 140V170", dashed: true },
    { d: "M167 214H215", dashed: false },
    { d: "M305 214H357", dashed: false },
] as const;

export function UmlClassTemplatePreview() {
    return (
        <div className={previewBackgroundClassName}>
            <div className="absolute -top-28 -left-24 size-72 rounded-full bg-blue-400/12 blur-3xl" />
            <div className="absolute -right-20 -bottom-32 size-72 rounded-full bg-emerald-400/12 blur-3xl" />
            <svg
                aria-hidden="true"
                className="absolute inset-0 size-full text-slate-400"
                viewBox="0 0 520 280"
                fill="none"
                preserveAspectRatio="none"
            >
                {lines.map((line) => (
                    <path
                        key={line.d}
                        d={line.d}
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeDasharray={line.dashed ? "4 3" : undefined}
                    />
                ))}
                {/* hollow triangles where the subclasses meet their parent */}
                <path
                    d="M207 39L215 44L207 49Z"
                    className="fill-background"
                    stroke="currentColor"
                    strokeWidth="1.5"
                />
                <path
                    d="M313 39L305 44L313 49Z"
                    className="fill-background"
                    stroke="currentColor"
                    strokeWidth="1.5"
                />
                {/* open arrows, and the filled diamond where the order owns its lines */}
                <path
                    d="M106 166L110 172L114 166M406 172L410 178L414 172"
                    stroke="currentColor"
                    strokeWidth="1.5"
                />
                <path d="M359 210L365 214L359 218" stroke="currentColor" strokeWidth="1.5" />
                <path d="M155 214L161 210L167 214L161 218Z" fill="currentColor" />
            </svg>

            <PreviewStructure
                style={previewBox(215, 16, 90, 56)}
                tone="blue"
                sections={[[0.7, 0.55], [0.8]]}
            />
            <PreviewStructure
                style={previewBox(65, 88, 90, 52)}
                tone="blue"
                sections={[[0.6], [0.75]]}
            />
            <PreviewStructure
                style={previewBox(365, 88, 90, 52)}
                tone="blue"
                sections={[[0.5], [0.8]]}
            />
            <PreviewStructure
                style={previewBox(65, 172, 90, 84)}
                tone="green"
                sections={[
                    [0.6, 0.75, 0.5],
                    [0.7, 0.55],
                ]}
            />
            <PreviewStructure
                style={previewBox(215, 184, 90, 60)}
                tone="green"
                sections={[[0.65, 0.5], [0.75]]}
            />
            <PreviewStructure
                style={previewBox(365, 178, 90, 72)}
                tone="green"
                sections={[[0.6, 0.5, 0.7], [0.85]]}
            />
        </div>
    );
}
