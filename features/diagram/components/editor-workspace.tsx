"use client";

import { useState } from "react";
import { cn } from "cn";
import { PanelLeftOpen, PanelRightOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { useIsDesktop } from "@/hooks/use-is-desktop";
import { ComponentInspector } from "./component-inspector";
import { DiagramCanvas } from "./diagram-canvas";
import { NodeLibraryPanel } from "./node-library-panel";
import { PanelResizer } from "./panel-resizer";

const PANEL_WIDTH = 380;

export function EditorWorkspace() {
    const isDesktop = useIsDesktop();
    const [isLibraryVisible, setIsLibraryVisible] = useState(true);
    const [isInspectorVisible, setIsInspectorVisible] = useState(true);
    const [libraryWidth, setLibraryWidth] = useState(PANEL_WIDTH);
    const [inspectorWidth, setInspectorWidth] = useState(PANEL_WIDTH);
    const [isResizing, setIsResizing] = useState(false);
    // Asking for the code of a sequence brings a hidden panel back
    const codeOpen = useDiagramStore(
        (state) =>
            state.selectedNodeIds.length === 1 &&
            state.selectedNodeIds[0] === state.sequenceCodeNodeId,
    );
    if (codeOpen && !isInspectorVisible) setIsInspectorVisible(true);

    if (!isDesktop) {
        return <DiagramCanvas />;
    }

    return (
        <div
            // The glide is for showing and hiding and would lag behind a drag
            className={cn(
                "relative grid min-h-0 flex-1",
                !isResizing && "transition-[grid-template-columns] duration-200 ease-out",
            )}
            style={{
                gridTemplateColumns: `${isLibraryVisible ? libraryWidth : 0}px minmax(0, 1fr) ${isInspectorVisible ? inspectorWidth : 0}px`,
            }}
        >
            <div className={isLibraryVisible ? "min-h-0 bg-muted/15" : "min-h-0"}>
                {isLibraryVisible ? (
                    <NodeLibraryPanel onHide={() => setIsLibraryVisible(false)} />
                ) : null}
            </div>
            <div className="min-h-0 min-w-0">
                <DiagramCanvas />
            </div>
            <div
                data-onboarding="inspector"
                className={isInspectorVisible ? "min-h-0 min-w-0 bg-muted/15" : "min-h-0 min-w-0"}
            >
                {isInspectorVisible ? (
                    <ComponentInspector onHide={() => setIsInspectorVisible(false)} />
                ) : null}
            </div>
            {isLibraryVisible ? (
                <PanelResizer
                    label="Resize component library"
                    side="left"
                    width={libraryWidth}
                    reserved={isInspectorVisible ? inspectorWidth : 0}
                    onResize={setLibraryWidth}
                    onResizingChange={setIsResizing}
                />
            ) : null}
            {isInspectorVisible ? (
                <PanelResizer
                    label="Resize configuration panel"
                    side="right"
                    width={inspectorWidth}
                    reserved={isLibraryVisible ? libraryWidth : 0}
                    onResize={setInspectorWidth}
                    onResizingChange={setIsResizing}
                />
            ) : null}
            {!isLibraryVisible ? (
                <PanelRestoreButton
                    label="Show component library"
                    side="left"
                    onClick={() => setIsLibraryVisible(true)}
                />
            ) : null}
            {!isInspectorVisible ? (
                <PanelRestoreButton
                    label="Show configuration panel"
                    side="right"
                    onClick={() => setIsInspectorVisible(true)}
                />
            ) : null}
        </div>
    );
}

function PanelRestoreButton({
    label,
    side,
    onClick,
}: {
    label: string;
    side: "left" | "right";
    onClick: () => void;
}) {
    const Icon = side === "left" ? PanelLeftOpen : PanelRightOpen;

    return (
        <div
            className={
                side === "left"
                    ? "pointer-events-none absolute top-3 left-3 z-20"
                    : "pointer-events-none absolute top-3 right-3 z-20"
            }
        >
            <Tooltip>
                <TooltipTrigger
                    render={
                        <Button
                            type="button"
                            variant="outline"
                            size="icon-lg"
                            className="pointer-events-auto bg-sidebar shadow-sm"
                            aria-label={label}
                            onClick={onClick}
                        />
                    }
                >
                    <Icon />
                </TooltipTrigger>
                <TooltipContent side={side === "left" ? "right" : "left"}>{label}</TooltipContent>
            </Tooltip>
        </div>
    );
}
