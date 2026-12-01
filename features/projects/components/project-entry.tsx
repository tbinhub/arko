"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { LoaderCircle } from "lucide-react";
import {
    createDiagram,
    getProject,
    getProjectDiagrams,
} from "@/features/projects/lib/project-repository";

export function ProjectEntry({ projectId }: { projectId: string }) {
    const router = useRouter();
    const data = useLiveQuery(async () => {
        const [project, diagrams] = await Promise.all([
            getProject(projectId),
            getProjectDiagrams(projectId),
        ]);
        return { project, diagrams };
    }, [projectId]);

    useEffect(() => {
        if (!data) return;
        if (!data.project) {
            router.replace("/projects");
            return;
        }

        const preferred = data.diagrams.find(
            (diagram) => diagram.id === data.project?.lastOpenedDiagramId,
        );
        const diagram = preferred ?? data.diagrams.at(-1);

        if (diagram) {
            router.replace(`/projects/${projectId}/diagrams/${diagram.id}` as Route);
            return;
        }

        void createDiagram(projectId).then((created) => {
            router.replace(`/projects/${projectId}/diagrams/${created.id}` as Route);
        });
    }, [data, projectId, router]);

    return (
        <main className="grid min-h-dvh place-items-center bg-background">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderCircle className="size-4 animate-spin" />
                Opening project…
            </div>
        </main>
    );
}
