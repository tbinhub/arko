"use client";

import { ReactFlowProvider } from "@xyflow/react";
import type { DiagramDocument } from "@/features/diagram/model/types";
import { DiagramStoreProvider } from "@/features/diagram/store/diagram-store-provider";
import { Onboarding } from "@/features/onboarding/components/onboarding";
import { EditorHeader } from "./editor-header";
import { EditorKeyboardShortcuts } from "./editor-keyboard-shortcuts";
import { EditorPersistence } from "./editor-persistence";
import { EditorWorkspace } from "./editor-workspace";

export function EditorShell({
    projectId,
    initialDocument,
}: {
    projectId: string;
    initialDocument: DiagramDocument;
}) {
    return (
        <DiagramStoreProvider initialDocument={initialDocument}>
            <ReactFlowProvider>
                <EditorKeyboardShortcuts>
                    <EditorPersistence projectId={projectId} />
                    <main className="flex h-dvh flex-col overflow-hidden bg-background">
                        <EditorHeader projectId={projectId} diagramId={initialDocument.id} />
                        <div className="flex min-h-0 flex-1">
                            <EditorWorkspace />
                        </div>
                    </main>
                    <Onboarding diagramId={initialDocument.id} />
                </EditorKeyboardShortcuts>
            </ReactFlowProvider>
        </DiagramStoreProvider>
    );
}
