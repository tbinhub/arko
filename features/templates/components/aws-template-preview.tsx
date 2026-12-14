import { svg as ecs } from "@thesvg/icons/aws-amazon-elastic-container-service";
import { svg as rds } from "@thesvg/icons/aws-amazon-rds";
import { svg as alb } from "@thesvg/icons/aws-elastic-load-balancing";
import { createRawSvgIcon } from "@/features/diagram/nodes/component/component-icon-renderer";

const LoadBalancer = createRawSvgIcon(alb, "preview-alb");
const Task = createRawSvgIcon(ecs, "preview-ecs");
const Database = createRawSvgIcon(rds, "preview-rds");

const nodes = [
    { icon: LoadBalancer, x: 16, y: 50 },
    { icon: Task, x: 50, y: 26 },
    { icon: Task, x: 50, y: 74 },
    { icon: Database, x: 84, y: 50 },
];

export function AwsTemplatePreview() {
    return (
        <div
            className="relative h-full min-h-60 overflow-hidden bg-[radial-gradient(color-mix(in_oklch,var(--border),transparent_14%)_1px,transparent_1px)] bg-size-[17px_17px]"
            aria-hidden="true"
        >
            <div className="absolute -top-28 -left-20 size-72 rounded-full bg-orange-400/12 blur-3xl" />
            <div className="absolute -right-20 -bottom-32 size-72 rounded-full bg-blue-400/12 blur-3xl" />
            <svg
                className="absolute inset-0 size-full"
                viewBox="0 0 500 250"
                fill="none"
                preserveAspectRatio="none"
                strokeWidth="2"
                strokeLinecap="round"
            >
                {[65, 185].map((y) => (
                    <g key={y}>
                        <path
                            d={`M80 125 C190 125 140 ${y} 250 ${y} S310 125 420 125`}
                            className="stroke-border"
                        />
                        <path
                            d={`M80 125 C190 125 140 ${y} 250 ${y}`}
                            className="arko-edge-flow stroke-orange-500"
                        />
                        <path
                            d={`M250 ${y} C360 ${y} 310 125 420 125`}
                            className="arko-edge-flow stroke-blue-500"
                        />
                    </g>
                ))}
            </svg>
            {nodes.map(({ icon: Icon, x, y }) => (
                <span
                    key={x + "-" + y}
                    style={{ left: x + "%", top: y + "%" }}
                    className="absolute grid aspect-square w-[16%] max-w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl border bg-card shadow-sm transition-shadow group-hover:shadow-md"
                >
                    <Icon className="size-[54%] overflow-hidden rounded-md" />
                </span>
            ))}
        </div>
    );
}
