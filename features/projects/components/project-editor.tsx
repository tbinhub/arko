"use client";

import Link from "next/link";
import { memo, useEffect, useState } from "react";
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
import type { DiagramRecord } from "@/features/projects/model/types";

// Every save makes the live query answer again
// The editor owns its document once it is open so it must not draw again for that
const OpenDiagram = memo(
    function OpenDiagram({ projectId, diagram }: { projectId: string; diagram: DiagramRecord }) {
        const [initialDocument] = useState(() => toDiagramDocument(diagram));
        return <EditorShell projectId={projectId} initialDocument={initialDocument} />;
    },
    (previous, next) =>
        previous.projectId === next.projectId && previous.diagram.id === next.diagram.id,
);

export function ProjectEditor({ projectId, diagramId }: { projectId: string; diagramId: string }) {
    const diagram = useLiveQuery(() => getDiagram(diagramId), [diagramId]);

    const belongsToProject = diagram?.projectId === projectId;

    useEffect(() => {
        if (belongsToProject) void markDiagramOpened(projectId, diagramId);
    }, [belongsToProject, diagramId, projectId]);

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

    return <OpenDiagram key={diagram.id} projectId={projectId} diagram={diagram} />;
}
