import { Skeleton } from "@/components/ui/skeleton";

export default function TemplateLoading() {
    return (
        <main className="min-h-dvh bg-background p-4">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="mt-4 h-[calc(100dvh-5rem)] w-full rounded-xl" />
        </main>
    );
}
