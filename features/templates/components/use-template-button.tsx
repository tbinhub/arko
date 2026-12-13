"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createProjectFromTemplate } from "@/features/projects/lib/project-repository";

export function UseTemplateButton({ templateId }: { templateId: string }) {
    const router = useRouter();
    const [isCreating, setIsCreating] = useState(false);

    async function useTemplate() {
        setIsCreating(true);
        try {
            const { project, document } = await createProjectFromTemplate(templateId);
            router.push(`/projects/${project.id}/diagrams/${document.id}` as Route);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "The template could not be used.");
            setIsCreating(false);
        }
    }

    return (
        <Button className="h-10 rounded-full px-5" disabled={isCreating} onClick={useTemplate}>
            {isCreating ? <LoaderCircle className="animate-spin" /> : null}
            Use template
            {!isCreating ? <ArrowRight /> : null}
        </Button>
    );
}
