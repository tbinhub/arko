import {
    Binary,
    Database,
    HardDrive,
    Layers,
    MonitorSmartphone,
    Search,
    Sparkles,
    Workflow,
} from "lucide-react";
import { PreviewNode } from "./preview-node";

// Node centres in the 520 x 280 viewBox, shared by the connector paths and the node positions.
const columns = [62, 192, 322, 452] as const;
const topRow = 55;
const middleRow = 140;
const bottomRow = 225;

const flows = [
    { d: "M99 55H155", tone: "text-emerald-500" },
    { d: "M229 55H285", tone: "text-emerald-500" },
    { d: "M322 83V112", tone: "text-violet-500" },
    { d: "M99 225H155", tone: "text-blue-500" },
    { d: "M229 225H285", tone: "text-blue-500" },
    { d: "M322 197V168", tone: "text-violet-500" },
    { d: "M359 225H415", tone: "text-amber-500" },
    { d: "M452 253V270H62V253", tone: "text-amber-500" },
] as const;

function position(column: number, row: number) {
    return { left: `${(column / 520) * 100}%`, top: `${(row / 280) * 100}%` };
}

const nodeClassName = "h-[20%] w-[14%] -translate-x-1/2 -translate-y-1/2";

export function RagTemplatePreview() {
    return (
        <div className="relative h-full min-h-60 overflow-hidden bg-[radial-gradient(color-mix(in_oklch,var(--border),transparent_14%)_1px,transparent_1px)] bg-size-[17px_17px]">
            <div className="absolute -top-28 -left-24 size-72 rounded-full bg-violet-400/12 blur-3xl" />
            <div className="absolute -right-20 -bottom-32 size-72 rounded-full bg-amber-400/12 blur-3xl" />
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
                style={position(columns[0], topRow)}
                icon={HardDrive}
                tone="green"
            />
            <PreviewNode
                className={nodeClassName}
                style={position(columns[1], topRow)}
                icon={Layers}
                tone="green"
            />
            <PreviewNode
                className={nodeClassName}
                style={position(columns[2], topRow)}
                icon={Binary}
                tone="violet"
            />
            <PreviewNode
                className={nodeClassName}
                style={position(columns[2], middleRow)}
                icon={Database}
                tone="violet"
            />
            <PreviewNode
                className={nodeClassName}
                style={position(columns[0], bottomRow)}
                icon={MonitorSmartphone}
                tone="blue"
            />
            <PreviewNode
                className={nodeClassName}
                style={position(columns[1], bottomRow)}
                icon={Workflow}
                tone="blue"
            />
            <PreviewNode
                className={nodeClassName}
                style={position(columns[2], bottomRow)}
                icon={Search}
                tone="blue"
            />
            <PreviewNode
                className={nodeClassName}
                style={position(columns[3], bottomRow)}
                icon={Sparkles}
                tone="amber"
            />
        </div>
    );
}
