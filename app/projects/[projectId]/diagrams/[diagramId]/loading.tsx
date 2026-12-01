import { Skeleton } from "@/components/ui/skeleton";

export default function DiagramLoading() {
    return (
        <main className="min-h-dvh bg-background p-3">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="mt-3 h-[calc(100dvh-5.75rem)] w-full rounded-xl" />
        </main>
    );
}
