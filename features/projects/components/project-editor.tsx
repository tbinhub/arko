"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { FileQuestion, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/components/ui/empty";
import { EditorShell } from "@/features/diagram/components/editor-shell";
import {
    getDiagram,
    markDiagramOpened,
    toDiagramDocument,
} from "@/features/projects/lib/project-repository";

export function ProjectEditor({ projectId, diagramId }: { projectId: string; diagramId: string }) {
    const diagram = useLiveQuery(() => getDiagram(diagramId), [diagramId]);

    useEffect(() => {
        if (diagram?.projectId === projectId) void markDiagramOpened(projectId, diagramId);
    }, [diagram, diagramId, projectId]);

    if (diagram === undefined) {
        return (
            <main className="grid min-h-dvh place-items-center bg-background">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <LoaderCircle className="size-4 animate-spin" />
                    Opening diagram…
                </div>
            </main>
        );
    }

    if (!diagram || diagram.projectId !== projectId) {
        return (
            <main className="grid min-h-dvh place-items-center bg-background p-4">
                <Empty className="max-w-md border">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <FileQuestion />
                        </EmptyMedia>
                        <EmptyTitle>Diagram not found</EmptyTitle>
                        <EmptyDescription>
                            This diagram does not exist in the selected project.
                        </EmptyDescription>
                    </EmptyHeader>
                    <Button render={<Link href="/projects" />}>Back to projects</Button>
                </Empty>
            </main>
        );
    }

    return (
        <EditorShell
            key={diagram.id}
            projectId={projectId}
            initialDocument={toDiagramDocument(diagram)}
        />
    );
}
