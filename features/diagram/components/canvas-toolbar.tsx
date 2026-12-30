"use client";

import type { ComponentType } from "react";
import {
    Focus,
    Grid3X3,
    Hand,
    Magnet,
    Waypoints,
    MousePointer2,
    Scan,
    Type,
    ZoomIn,
    ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AutoLayoutControl } from "./auto-layout-control";

export type CanvasTool = "select" | "hand" | "text";
export type CanvasSettings = {
    snapToGrid: boolean;
    gridVisible: boolean;
    dependencyFocus: boolean;
};

type ToolButtonProps = {
    label: string;
    icon: ComponentType<{ className?: string }>;
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
};

function ToolButton({ label, icon: Icon, active, disabled, onClick }: ToolButtonProps) {
    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        type="button"
                        variant={active ? "secondary" : "ghost"}
                        size="icon"
                        disabled={disabled}
                        aria-label={label}
                        aria-pressed={active}
                        className="size-8"
                        onClick={onClick}
                    />
                }
            >
                <Icon className="size-4" />
            </TooltipTrigger>
            <TooltipContent side="bottom">{label}</TooltipContent>
        </Tooltip>
    );
}

export function CanvasToolbar({
    activeTool,
    canFitSelection,
    onToolChange,
    onZoomIn,
    onZoomOut,
    onFitSelection,
    onFitView,
    settings,
    onSettingChange,
}: {
    activeTool: CanvasTool;
    canFitSelection: boolean;
    onToolChange: (tool: CanvasTool) => void;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onFitSelection: () => void;
    onFitView: () => void;
    settings: CanvasSettings;
    onSettingChange: (setting: keyof CanvasSettings, enabled: boolean) => void;
}) {
    return (
        <div
            role="toolbar"
            aria-label="Canvas tools"
            className="absolute top-3 left-1/2 z-30 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-xl border bg-background/95 p-1.5 shadow-md backdrop-blur-sm"
        >
            <div className="flex shrink-0 items-center gap-0.5">
                <ToolButton
                    label="Select"
                    icon={MousePointer2}
                    active={activeTool === "select"}
                    onClick={() => onToolChange("select")}
                />
                <ToolButton
                    label="Hand tool"
                    icon={Hand}
                    active={activeTool === "hand"}
                    onClick={() => onToolChange("hand")}
                />
                <ToolButton
                    label="Content"
                    icon={Type}
                    active={activeTool === "text"}
                    onClick={() => onToolChange(activeTool === "text" ? "select" : "text")}
                />
            </div>

            <Separator orientation="vertical" className="mx-0.5 h-5! w-px! shrink-0" />

            <div className="flex shrink-0 items-center gap-0.5">
                <ToolButton label="Zoom out" icon={ZoomOut} onClick={onZoomOut} />
                <ToolButton label="Zoom in" icon={ZoomIn} onClick={onZoomIn} />
                <ToolButton
                    label="Zoom to selection"
                    icon={Focus}
                    disabled={!canFitSelection}
                    onClick={onFitSelection}
                />
                <ToolButton label="Fit view" icon={Scan} onClick={onFitView} />
            </div>

            <Separator orientation="vertical" className="mx-0.5 h-5! w-px! shrink-0" />

            <AutoLayoutControl />

            <Separator orientation="vertical" className="mx-0.5 h-5! w-px! shrink-0" />

            <div className="flex shrink-0 items-center gap-0.5">
                <ToolButton
                    label="Snap to grid"
                    icon={Magnet}
                    active={settings.snapToGrid}
                    onClick={() => onSettingChange("snapToGrid", !settings.snapToGrid)}
                />
                <ToolButton
                    label="Highlight dependencies"
                    icon={Waypoints}
                    active={settings.dependencyFocus}
                    onClick={() => onSettingChange("dependencyFocus", !settings.dependencyFocus)}
                />
                <ToolButton
                    label="Grid visibility"
                    icon={Grid3X3}
                    active={settings.gridVisible}
                    onClick={() => onSettingChange("gridVisible", !settings.gridVisible)}
                />
            </div>
        </div>
    );
}
