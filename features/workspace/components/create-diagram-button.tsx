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

export function CreateDiagramButton({
    children = "New diagram",
    variant = "default",
    className,
    showIcon = true,
}: CreateDiagramButtonProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    function createDiagram() {
        startTransition(() => router.push("/projects"));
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
