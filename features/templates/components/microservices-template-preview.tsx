import { Boxes, Database, MonitorSmartphone, Waypoints } from "lucide-react";
import { PreviewNode } from "./preview-node";

// Node centres in the 520 x 280 viewBox, shared by the connector paths and the node positions.
const columns = [62, 192, 322, 452] as const;
const rows = [55, 140, 225] as const;

const tones = ["violet", "green", "amber"] as const;
const strokeTones = {
    violet: "text-violet-500",
    green: "text-emerald-500",
    amber: "text-amber-500",
} as const;

const flows = [
    { d: "M99 140H155", tone: "text-blue-500" },
    ...rows.map((row, index) => ({
        d: row === 140 ? "M229 140H285" : `M229 140C257 140 257 ${row} 285 ${row}`,
        tone: strokeTones[tones[index]],
    })),
    ...rows.map((row, index) => ({
        d: `M359 ${row}H415`,
        tone: strokeTones[tones[index]],
    })),
];

function position(column: number, row: number) {
    return { left: `${(column / 520) * 100}%`, top: `${(row / 280) * 100}%` };
}

const nodeClassName = "h-[20%] w-[14%] -translate-x-1/2 -translate-y-1/2";

export function MicroservicesTemplatePreview() {
    return (
        <div className="relative h-full min-h-60 overflow-hidden bg-[radial-gradient(color-mix(in_oklch,var(--border),transparent_14%)_1px,transparent_1px)] bg-size-[17px_17px]">
            <div className="absolute -top-28 -right-24 size-72 rounded-full bg-blue-400/12 blur-3xl" />
            <div className="absolute -bottom-32 -left-20 size-72 rounded-full bg-emerald-400/12 blur-3xl" />
            <svg
                aria-hidden="true"
                className="absolute inset-0 size-full"
                viewBox="0 0 520 280"
                fill="none"
                preserveAspectRatio="none"
            >
                {flows.map((flow) => (
                    <path
                        key={`track-${flow.d}`}
                        d={flow.d}
                        className="text-border"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinejoin="round"
                    />
                ))}
                {flows.map((flow) => (
                    <path
                        key={`flow-${flow.d}`}
                        d={flow.d}
                        className={`arko-edge-flow ${flow.tone}`}
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                ))}
            </svg>

            <PreviewNode
                className={nodeClassName}
                style={position(columns[0], rows[1])}
                icon={MonitorSmartphone}
                tone="blue"
            />
            <PreviewNode
                className={nodeClassName}
                style={position(columns[1], rows[1])}
                icon={Waypoints}
                tone="blue"
            />
            {rows.map((row, index) => (
                <PreviewNode
                    key={`service-${row}`}
                    className={nodeClassName}
                    style={position(columns[2], row)}
                    icon={Boxes}
                    tone={tones[index]}
                />
            ))}
            {rows.map((row, index) => (
                <PreviewNode
                    key={`database-${row}`}
                    className={nodeClassName}
                    style={position(columns[3], row)}
                    icon={Database}
                    tone={tones[index]}
                />
            ))}
        </div>
    );
}
