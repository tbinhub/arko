"use client";

import { useCallback, useEffect, useRef } from "react";
import { saveDiagram } from "@/features/projects/lib/project-repository";
import {
    useDiagramStore,
    useDiagramStoreApi,
} from "@/features/diagram/store/diagram-store-provider";

export function EditorPersistence({ projectId }: { projectId: string }) {
    const storeApi = useDiagramStoreApi();
    const revision = useDiagramStore((state) => state.revision);
    const savedRevision = useRef(revision);

    // Opening a diagram or picking a node changes nothing worth writing
    const save = useCallback(() => {
        const state = storeApi.getState();
        if (state.revision === savedRevision.current) return;
        savedRevision.current = state.revision;
        void saveDiagram(projectId, state.document);
    }, [projectId, storeApi]);

    useEffect(() => {
        const timeout = window.setTimeout(save, 250);
        return () => window.clearTimeout(timeout);
    }, [save, revision]);

    // Leaving within the short wait must not lose the last change
    useEffect(() => {
        const saveWhenHidden = () => {
            if (window.document.visibilityState === "hidden") save();
        };
        window.document.addEventListener("visibilitychange", saveWhenHidden);
        window.addEventListener("pagehide", save);
        return () => {
            window.document.removeEventListener("visibilitychange", saveWhenHidden);
            window.removeEventListener("pagehide", save);
            save();
        };
    }, [save]);

    return null;
}
