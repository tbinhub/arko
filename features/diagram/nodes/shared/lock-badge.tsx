import { LockKeyhole } from "lucide-react";

// A small grey lock above a node that cannot be moved or edited
export function LockBadge() {
    return (
        <span
            data-node-export-exclude
            aria-label="Locked"
            role="img"
            className="pointer-events-none absolute -top-8 left-1/2 z-10 flex size-5 -translate-x-1/2 items-center justify-center rounded-full bg-muted text-muted-foreground ring-1 ring-border"
        >
            <LockKeyhole className="size-3.5" />
        </span>
    );
}
