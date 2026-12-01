"use client";

import { useEffect, useRef } from "react";
import { saveDiagram } from "@/features/projects/lib/project-repository";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";

export function EditorPersistence({ projectId }: { projectId: string }) {
    const document = useDiagramStore((state) => state.document);
    const latestDocument = useRef(document);

    useEffect(() => {
        latestDocument.current = document;
    }, [document]);

    useEffect(() => {
        const timeout = window.setTimeout(() => void saveDiagram(projectId, document), 250);
        return () => window.clearTimeout(timeout);
    }, [document, projectId]);

    useEffect(
        () => () => {
            void saveDiagram(projectId, latestDocument.current);
        },
        [projectId],
    );

    return null;
}
