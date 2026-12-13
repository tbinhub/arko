import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

export function PreviewNode({
    className,
    style,
    icon: Icon,
    tone,
}: {
    className: string;
    style?: CSSProperties;
    icon: LucideIcon;
    tone: "blue" | "green" | "amber" | "violet";
}) {
    const toneClasses = {
        blue: "border-blue-300/70 text-blue-600 bg-blue-50/90",
        green: "border-emerald-300/70 text-emerald-600 bg-emerald-50/90",
        amber: "border-amber-300/70 text-amber-600 bg-amber-50/90",
        violet: "border-violet-300/70 text-violet-600 bg-violet-50/90",
    } as const;

    return (
        <span
            style={style}
            className={cn(
                "absolute z-10 grid place-items-center rounded-xl border bg-background shadow-sm transition-shadow duration-300 group-hover:shadow-md",
                toneClasses[tone],
                className,
            )}
        >
            <Icon className="size-[34%]" strokeWidth={1.8} />
        </span>
    );
}
