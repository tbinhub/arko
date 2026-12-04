"use client";

import { useState } from "react";
import { PanelLeftOpen, PanelRightOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useIsDesktop } from "@/hooks/use-is-desktop";
import { ComponentInspector } from "./component-inspector";
import { DiagramCanvas } from "./diagram-canvas";
import { NodeLibraryPanel } from "./node-library-panel";

export function EditorWorkspace() {
    const isDesktop = useIsDesktop();
    const [isLibraryVisible, setIsLibraryVisible] = useState(true);
    const [isInspectorVisible, setIsInspectorVisible] = useState(true);

    if (!isDesktop) {
        return <DiagramCanvas />;
    }

    return (
        <div
            className="relative grid min-h-0 flex-1 transition-[grid-template-columns] duration-200 ease-out"
            style={{
                gridTemplateColumns: `${isLibraryVisible ? "380px" : "0px"} minmax(0, 1fr) ${isInspectorVisible ? "380px" : "0px"}`,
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
            <div className={isInspectorVisible ? "min-h-0 min-w-0 bg-muted/15" : "min-h-0 min-w-0"}>
                {isInspectorVisible ? (
                    <ComponentInspector onHide={() => setIsInspectorVisible(false)} />
                ) : null}
            </div>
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
