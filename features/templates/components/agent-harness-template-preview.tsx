import {
    Activity,
    BrainCircuit,
    Database,
    FolderGit2,
    Gauge,
    Laptop,
    Layers,
    Lock,
    Network,
    Plug,
    Repeat,
    ScanEye,
    ShieldCheck,
    Sparkles,
    SquareTerminal,
    User,
    Webhook,
    Workflow,
    Zap,
    type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { PreviewNode } from "./preview-node";

type Tone = "blue" | "green" | "amber" | "violet";

const groupTones = {
    blue: "border-blue-300/70 bg-blue-100/40",
    green: "border-emerald-300/70 bg-emerald-100/40",
    amber: "border-amber-300/70 bg-amber-100/40",
    violet: "border-violet-300/70 bg-violet-100/40",
    red: "border-red-300/70 bg-red-100/40",
    pink: "border-pink-300/70 bg-pink-100/40",
    gray: "border-slate-300/80 bg-slate-100/50",
} as const;

const flowTones = {
    blue: "text-blue-500",
    green: "text-emerald-500",
    amber: "text-amber-500",
    violet: "text-violet-500",
    red: "text-red-500",
    pink: "text-violet-500",
    gray: "text-slate-500",
} as const;

// Everything is laid out in a 520 x 280 viewBox mirrored around the vertical axis at x = 260.
const rowY = [6, 78, 150, 222] as const;
const groupHeight = 52;
const nodeHalfWidth = 17;
const columns = {
    left: { x: 14, width: 140 },
    center: { x: 170, width: 180 },
    right: { x: 366, width: 140 },
} as const;

type PreviewGroup = {
    column: keyof typeof columns;
    row: number;
    color: keyof typeof groupTones;
    tone: Tone;
    icons: readonly LucideIcon[];
};

const groups: readonly PreviewGroup[] = [
    { column: "center", row: 0, color: "red", tone: "amber", icons: [Webhook, Lock, ShieldCheck] },
    { column: "left", row: 0, color: "blue", tone: "blue", icons: [User, Laptop] },
    { column: "left", row: 2, color: "amber", tone: "amber", icons: [BrainCircuit, Database] },
    { column: "center", row: 1, color: "violet", tone: "violet", icons: [Layers, Repeat, Network] },
    { column: "right", row: 0, color: "green", tone: "green", icons: [Plug, Workflow] },
    { column: "center", row: 2, color: "pink", tone: "violet", icons: [Sparkles, Workflow, Zap] },
    { column: "right", row: 1, color: "green", tone: "green", icons: [SquareTerminal, FolderGit2] },
    { column: "center", row: 3, color: "gray", tone: "blue", icons: [ScanEye, Activity, Gauge] },
];

function nodeCentres(group: PreviewGroup) {
    const { x, width } = columns[group.column];
    const count = group.icons.length;
    const spacing = (width - 20) / count;
    const y = rowY[group.row] + groupHeight / 2 + 2;
    return group.icons.map((_, index) => ({ x: x + 10 + spacing * (index + 0.5), y }));
}

const centres = groups.map(nodeCentres);

const groupFlows = groups.flatMap((group, index) =>
    centres[index].slice(1).map((point, step) => {
        const previous = centres[index][step];
        return {
            d: `M${previous.x + nodeHalfWidth} ${previous.y}H${point.x - nodeHalfWidth}`,
            tone: flowTones[group.color],
        };
    }),
);

const at = (groupIndex: number, nodeIndex: number) => centres[groupIndex][nodeIndex];
const curve = (from: ReturnType<typeof at>, to: ReturnType<typeof at>) => {
    const startX = from.x + nodeHalfWidth;
    const endX = to.x - nodeHalfWidth;
    const pull = (endX - startX) / 2;
    return `M${startX} ${from.y}C${startX + pull} ${from.y} ${endX - pull} ${to.y} ${endX} ${to.y}`;
};

const crossFlows = [
    { d: curve(at(1, 1), at(3, 0)), tone: flowTones.blue },
    { d: curve(at(2, 1), at(3, 0)), tone: flowTones.amber },
    { d: `M${at(3, 1).x} ${at(3, 1).y - 17}V${at(0, 1).y + 17}`, tone: flowTones.red },
    { d: `M${at(3, 1).x} ${at(3, 1).y + 17}V${at(5, 1).y - 17}`, tone: flowTones.violet },
    { d: `M${at(5, 1).x} ${at(5, 1).y + 17}V${at(7, 1).y - 17}`, tone: flowTones.gray },
    {
        d: `M${at(0, 2).x + 17} ${at(0, 2).y}H${at(4, 0).x - 17}`,
        tone: flowTones.green,
    },
    { d: `M${at(4, 0).x} ${at(4, 0).y + 17}V${at(6, 0).y - 17}`, tone: flowTones.green },
];

const flows = [...groupFlows, ...crossFlows];

function percentX(value: number) {
    return `${(value / 520) * 100}%`;
}

function percentY(value: number) {
    return `${(value / 280) * 100}%`;
}

export function AgentHarnessTemplatePreview() {
    return (
        <div className="relative h-full min-h-60 overflow-hidden bg-[radial-gradient(color-mix(in_oklch,var(--border),transparent_14%)_1px,transparent_1px)] bg-size-[17px_17px]">
            <div className="absolute -top-28 -right-24 size-72 rounded-full bg-emerald-400/12 blur-3xl" />
            <div className="absolute -bottom-32 -left-20 size-72 rounded-full bg-violet-400/12 blur-3xl" />

            {groups.map((group) => (
                <div
                    key={`${group.column}-${group.row}`}
                    className={cn(
                        "absolute rounded-lg border border-dashed",
                        groupTones[group.color],
                    )}
                    style={{
                        left: percentX(columns[group.column].x),
                        top: percentY(rowY[group.row]),
                        width: percentX(columns[group.column].width),
                        height: percentY(groupHeight),
                    }}
                />
            ))}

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
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                    />
                ))}
                {flows.map((flow) => (
                    <path
                        key={`flow-${flow.d}`}
                        d={flow.d}
                        className={`arko-edge-flow ${flow.tone}`}
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                ))}
            </svg>

            {groups.flatMap((group, groupIndex) =>
                group.icons.map((icon, nodeIndex) => (
                    <PreviewNode
                        key={`${groupIndex}-${nodeIndex}`}
                        className="h-[10.5%] w-[6.5%] -translate-x-1/2 -translate-y-1/2 rounded-lg"
                        style={{
                            left: percentX(centres[groupIndex][nodeIndex].x),
                            top: percentY(centres[groupIndex][nodeIndex].y),
                        }}
                        icon={icon}
                        tone={group.tone}
                    />
                )),
            )}
        </div>
    );
}
