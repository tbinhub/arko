import { svg as lb } from "@thesvg/icons/gcp-cloud-load-balancing";
import { svg as compute } from "@thesvg/icons/gcp-compute-engine";
import { svg as storage } from "@thesvg/icons/gcp-cloud-storage";
import { svg as firestore } from "@thesvg/icons/gcp-firestore";
import { svg as sql } from "@thesvg/icons/gcp-cloud-sql";
import { createRawSvgIcon } from "@/features/diagram/nodes/component/component-icon-renderer";

const LoadBalancer = createRawSvgIcon(lb, "preview-gcp-lb");
const ComputeEngine = createRawSvgIcon(compute, "preview-gcp-compute");
const Storage = createRawSvgIcon(storage, "preview-gcp-storage");
const Firestore = createRawSvgIcon(firestore, "preview-gcp-firestore");
const CloudSql = createRawSvgIcon(sql, "preview-gcp-sql");

// A close-up of the template's middle, in a 500 x 250 viewBox: web server, internal load
// balancer, app server and Cloud SQL along the request path, with the stores each server reads
// straight above it.
const PATH = 174;
const ABOVE = 78;
const nodes = [
    { icon: LoadBalancer, x: 60, y: PATH },
    { icon: ComputeEngine, x: 155, y: PATH },
    { icon: LoadBalancer, x: 250, y: PATH },
    { icon: ComputeEngine, x: 345, y: PATH },
    { icon: CloudSql, x: 440, y: PATH },
    { icon: Storage, x: 155, y: ABOVE },
    { icon: Firestore, x: 345, y: ABOVE },
];
const lines = [
    { d: `M60 ${PATH}H155`, color: "stroke-green-500" },
    { d: `M155 ${PATH}H250`, color: "stroke-blue-500" },
    { d: `M250 ${PATH}H345`, color: "stroke-green-500" },
    { d: `M345 ${PATH}H440`, color: "stroke-amber-500" },
    { d: `M155 ${PATH}V${ABOVE}`, color: "stroke-amber-500" },
    { d: `M345 ${PATH}V${ABOVE}`, color: "stroke-amber-500" },
];

export function GcpTemplatePreview() {
    return (
        <div
            className="relative h-full min-h-60 overflow-hidden bg-[radial-gradient(color-mix(in_oklch,var(--border),transparent_14%)_1px,transparent_1px)] bg-size-[17px_17px]"
            aria-hidden="true"
        >
            <div className="absolute -top-28 -left-20 size-72 rounded-full bg-blue-400/12 blur-3xl" />
            <div className="absolute -right-20 -bottom-32 size-72 rounded-full bg-green-400/12 blur-3xl" />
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
