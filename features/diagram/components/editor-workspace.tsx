"use client";

import { useIsDesktop } from "@/hooks/use-is-desktop";
import { ComponentInspector } from "./component-inspector";
import { DiagramCanvas } from "./diagram-canvas";
import { NodeLibraryPanel } from "./node-library-panel";

export function EditorWorkspace() {
    const isDesktop = useIsDesktop();

    if (!isDesktop) {
        return <DiagramCanvas />;
    }

    return (
        <div className="grid min-h-0 flex-1 grid-cols-[380px_minmax(0,1fr)_380px]">
            <div className="min-h-0 bg-muted/15">
                <NodeLibraryPanel />
            </div>
            <div className="min-h-0 min-w-0">
                <DiagramCanvas />
            </div>
            <div className="min-h-0 min-w-0 bg-muted/15">
                <ComponentInspector />
            </div>
        </div>
    );
}
