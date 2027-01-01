"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

type CreateDiagramButtonProps = {
    children?: React.ReactNode;
    variant?: "default" | "outline" | "ghost";
    className?: string;
    showIcon?: boolean;
};

// The database code loads on the click so the home page stays light
async function resolveRoute() {
    const { resolveGetStarted } = await import("@/features/onboarding/lib/open-starter");
    return resolveGetStarted();
}

export function CreateDiagramButton({
    children = "New diagram",
    variant = "default",
    className,
    showIcon = true,
}: CreateDiagramButtonProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    function createDiagram() {
        startTransition(async () => {
            // The projects page is always a safe place to land
            const route = await resolveRoute().catch(() => undefined);
            startTransition(() => router.push(route ?? "/projects"));
        });
    }

    return (
        <Button
            type="button"
            size="lg"
            variant={variant}
            className={className}
            disabled={isPending}
            onClick={createDiagram}
        >
            {showIcon && <Plus />}
            {isPending ? "Opening…" : children}
        </Button>
    );
}
