import { svg as cloudfront } from "@thesvg/icons/aws-amazon-cloudfront";
import { svg as alb } from "@thesvg/icons/aws-elastic-load-balancing";
import { svg as ecs } from "@thesvg/icons/aws-amazon-elastic-container-service";
import { svg as elasticache } from "@thesvg/icons/aws-amazon-elasticache";
import { svg as aurora } from "@thesvg/icons/aws-amazon-aurora";
import { createRawSvgIcon } from "@/features/diagram/nodes/component/component-icon-renderer";

const CloudFront = createRawSvgIcon(cloudfront, "preview-aws-cloudfront");
const LoadBalancer = createRawSvgIcon(alb, "preview-aws-alb");
const Task = createRawSvgIcon(ecs, "preview-aws-ecs");
const Cache = createRawSvgIcon(elasticache, "preview-aws-elasticache");
const Aurora = createRawSvgIcon(aurora, "preview-aws-aurora");

// A close-up of the template's application tier, in a 500 x 250 viewBox: CloudFront and the
// load balancer on the middle row, an ECS service in each Availability Zone above and below it,
// the shared cache between them and the Aurora writer and reader on the right.
const TOP = 62;
const MIDDLE = 125;
const BOTTOM = 188;
const nodes = [
    { icon: CloudFront, x: 50, y: MIDDLE },
    { icon: LoadBalancer, x: 140, y: MIDDLE },
    { icon: Task, x: 250, y: TOP },
    { icon: Task, x: 250, y: BOTTOM },
    { icon: Cache, x: 345, y: MIDDLE },
    { icon: Aurora, x: 445, y: TOP },
    { icon: Aurora, x: 445, y: BOTTOM },
];
const lines = [
    { d: `M50 ${MIDDLE}H140`, color: "stroke-violet-500" },
    ...[TOP, BOTTOM].flatMap((y) => [
        { d: `M140 ${MIDDLE}C195 ${MIDDLE} 195 ${y} 250 ${y}`, color: "stroke-orange-500" },
        { d: `M250 ${y}C298 ${y} 298 ${MIDDLE} 345 ${MIDDLE}`, color: "stroke-blue-500" },
        { d: `M250 ${y}H445`, color: "stroke-blue-500" },
    ]),
    { d: `M445 ${TOP}V${BOTTOM}`, color: "stroke-blue-500" },
];

export function AwsTemplatePreview() {
    return (
        <div
            className="relative h-full min-h-60 overflow-hidden bg-[radial-gradient(color-mix(in_oklch,var(--border),transparent_14%)_1px,transparent_1px)] bg-size-[17px_17px]"
            aria-hidden="true"
        >
            <div className="absolute -top-28 -left-20 size-72 rounded-full bg-orange-400/12 blur-3xl" />
            <div className="absolute -right-20 -bottom-32 size-72 rounded-full bg-violet-400/12 blur-3xl" />
            <svg
                className="absolute inset-0 size-full"
                viewBox="0 0 500 250"
                fill="none"
                preserveAspectRatio="none"
                strokeWidth="2"
                strokeLinecap="round"
            >
                {lines.map(({ d, color }) => (
                    <g key={d}>
                        <path d={d} className="stroke-border" />
                        <path d={d} className={"arko-edge-flow " + color} />
                    </g>
                ))}
            </svg>
            {nodes.map(({ icon: Icon, x, y }) => (
                <span
                    key={x + "-" + y}
                    style={{ left: (x / 500) * 100 + "%", top: (y / 250) * 100 + "%" }}
                    className="absolute grid aspect-square w-[13%] max-w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl border bg-card shadow-sm transition-shadow group-hover:shadow-md"
                >
                    <Icon className="size-[54%] overflow-hidden rounded-md" />
                </span>
            ))}
        </div>
    );
}
