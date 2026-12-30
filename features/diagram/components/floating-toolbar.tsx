"use client";

import type { ReactNode } from "react";
import { Copy, GitBranch, LockKeyhole, Minus, Spline, Trash2, UnlockKeyhole } from "lucide-react";
import { AlignCenter, AlignLeft, AlignRight, ArrowLeftRight, Bold, Waypoints } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
    connectionColorPresets,
    connectionLineStyles,
    connectionMarkerLabels,
    connectionMarkers,
    connectionShapes,
} from "@/features/diagram/edges/connection/connection-edge.types";
import type { ConnectionEdgeData } from "@/features/diagram/edges/connection/connection-edge.types";
import { connectionPresetSwatches } from "@/features/diagram/edges/connection/connection-edge-appearance";
import { componentPresetSwatches } from "@/features/diagram/nodes/component/component-node-appearance";
import {
    componentColorPresets,
    type ComponentNodeData,
} from "@/features/diagram/nodes/component/component-node.types";
import {
    shapeFontSizes,
    shapeTextAlignments,
    type ShapeFontSize,
} from "@/features/diagram/nodes/shape/shape-node.constants";
import type { ShapeNodeData } from "@/features/diagram/nodes/shape/shape-node.types";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { borderStyleOptions } from "./border-style-options";
import { LineStylePreview, MarkerPreview } from "./connection-inspector";
import { capitalize } from "./tooltip-toggle";

const shellClassName =
    "nodrag nopan flex items-center gap-1 rounded-xl border bg-background p-1.5 shadow-md [&_svg]:size-5";

export function ToolbarShell({ children }: { children: ReactNode }) {
    return <div className={shellClassName}>{children}</div>;
}

export function Divider() {
    return <span aria-hidden="true" className="mx-1 h-6 w-px bg-foreground/15" />;
}

export function ToolbarButton({
    label,
    onClick,
    pressed,
    destructive,
    children,
}: {
    label: string;
    onClick: () => void;
    pressed?: boolean;
    destructive?: boolean;
    children: ReactNode;
}) {
    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={label}
                        aria-pressed={pressed}
                        className={cn(
                            pressed && "bg-accent",
                            destructive && "hover:bg-destructive/10 hover:text-destructive",
                        )}
                        onClick={onClick}
                    />
                }
            >
                {children}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    );
}

type Choice = { value: string; label: string; content: ReactNode; caption?: string };

// A button showing the current choice that opens a small grid of the others
export function ChoicePopover({
    label,
    value,
    choices,
    columns = 4,
    icon,
    onChange,
}: {
    label: string;
    value: string;
    choices: readonly Choice[];
    columns?: number;
    // Shown when no choice is the current one
    icon?: ReactNode;
    onChange: (value: string) => void;
}) {
    const current = choices.find((choice) => choice.value === value);
    return (
        <Popover>
            <PopoverTrigger
                render={
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={label}
                        title={label}
                    />
                }
            >
                {current?.content ?? icon}
            </PopoverTrigger>
            <PopoverContent side="top" sideOffset={8} className="w-auto gap-1 p-2 [&_svg]:size-5">
                <div
                    className="grid gap-1"
                    style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
                >
                    {choices.map((choice) => (
                        <Button
                            key={choice.value}
                            type="button"
                            variant="ghost"
                            size={choice.caption ? "sm" : "icon"}
                            aria-label={choice.label}
                            title={choice.label}
                            aria-pressed={choice.value === value}
                            className={cn(
                                choice.caption &&
                                    "h-14 w-16 flex-col gap-1.5 px-0 text-muted-foreground",
                                choice.value === value && "bg-accent text-foreground",
                            )}
                            onClick={() => onChange(choice.value)}
                        >
                            {choice.content}
                            {choice.caption ? (
                                <span className="text-[11px] leading-none font-medium">
                                    {choice.caption}
                                </span>
                            ) : null}
                        </Button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
}

function swatch(className: string) {
    return <span className={cn("size-5 rounded-full ring-1 ring-black/10", className)} />;
}

export function colorChoices(
    presets: readonly string[],
    swatches: Record<string, string>,
): Choice[] {
    return presets.map((preset) => ({
        value: preset,
        label: capitalize(preset),
        content: swatch(swatches[preset]),
    }));
}

const borderChoices: Choice[] = borderStyleOptions.map((option) => ({
    value: option.value,
    label: `${option.label} border`,
    content: option.icon,
}));
const nodeColorChoices = colorChoices(componentColorPresets, componentPresetSwatches);
const edgeColorChoices = colorChoices(connectionColorPresets, connectionPresetSwatches);
const shapeIcons = { straight: Minus, "smooth-step": GitBranch, bezier: Spline } as const;
const fontSizeLabels: Record<ShapeFontSize, string> = { sm: "S", md: "M", lg: "L", xl: "XL" };
const alignIcons = { left: AlignLeft, center: AlignCenter, right: AlignRight } as const;

// Toolbar above a component node
export function ComponentToolbar({ id, data }: { id: string; data: ComponentNodeData }) {
    const update = useDiagramStore((state) => state.updateComponentNode);
    const duplicate = useDiagramStore((state) => state.duplicateComponentNode);
    const toggleLock = useDiagramStore((state) => state.toggleComponentNodeLock);
    const remove = useDiagramStore((state) => state.deleteNode);
    const appearance = data.appearance;
    const patch = (next: Partial<typeof appearance>) =>
        update(id, { ...data, appearance: { ...appearance, ...next } });
    const style = !data.locked && !data.umlClass && !data.dbTable;

    return (
        <ToolbarShell>
            {style ? (
                <>
                    <ChoicePopover
                        label="Color preset"
                        value={appearance.preset}
                        choices={nodeColorChoices}
                        columns={5}
                        onChange={(preset) =>
                            patch({
                                preset: preset as typeof appearance.preset,
                                backgroundColor: null,
                                borderColor: null,
                                iconColor: null,
                                iconBackgroundColor: null,
                                textColor: null,
                            })
                        }
                    />
                    <ChoicePopover
                        label="Border style"
                        value={appearance.borderStyle}
                        choices={borderChoices}
                        columns={4}
                        onChange={(borderStyle) =>
                            patch({
                                borderStyle: borderStyle as typeof appearance.borderStyle,
                                ...(borderStyle === "dashed" && appearance.borderWidth < 2
                                    ? { borderWidth: 2 as const }
                                    : {}),
                            })
                        }
                    />
                    <Divider />
                </>
            ) : null}
            <ToolbarButton label="Clone node" onClick={() => duplicate(id)}>
                <Copy />
            </ToolbarButton>
            <ToolbarButton
                label={data.locked ? "Unlock node" : "Lock node"}
                pressed={data.locked}
                onClick={() => toggleLock(id)}
            >
                {data.locked ? <UnlockKeyhole /> : <LockKeyhole />}
            </ToolbarButton>
            <ToolbarButton label="Delete component" destructive onClick={() => remove(id)}>
                <Trash2 />
            </ToolbarButton>
        </ToolbarShell>
    );
}

// Toolbar above a shape or a text note
export function ShapeToolbar({ id, data }: { id: string; data: ShapeNodeData }) {
    const update = useDiagramStore((state) => state.updateShapeNode);
    const toggleLock = useDiagramStore((state) => state.toggleComponentNodeLock);
    const remove = useDiagramStore((state) => state.deleteNode);
    const isText = data.kind === "text";

    return (
        <ToolbarShell>
            {data.locked ? null : (
                <>
                    <ChoicePopover
                        label="Color preset"
                        value={data.preset}
                        choices={nodeColorChoices}
                        columns={5}
                        onChange={(preset) =>
                            update(id, {
                                preset: preset as ShapeNodeData["preset"],
                                backgroundColor: null,
                                borderColor: null,
                                textColor: null,
                            })
                        }
                    />
                    {isText ? null : (
                        <ChoicePopover
                            label="Border style"
                            value={data.borderStyle}
                            choices={borderChoices}
                            onChange={(borderStyle) =>
                                update(id, {
                                    borderStyle: borderStyle as ShapeNodeData["borderStyle"],
                                    // A dashed line reads too faint at one pixel
                                    ...(borderStyle === "dashed" && data.borderWidth < 2
                                        ? { borderWidth: 2 as const }
                                        : {}),
                                })
                            }
                        />
                    )}
                    <Divider />
                    <ChoicePopover
                        label="Font size"
                        value={data.fontSize}
                        choices={shapeFontSizes.map((size) => ({
                            value: size,
                            label: `Font size ${fontSizeLabels[size]}`,
                            content: (
                                <span className="text-sm font-semibold">
                                    {fontSizeLabels[size]}
                                </span>
                            ),
                        }))}
                        onChange={(fontSize) => update(id, { fontSize: fontSize as ShapeFontSize })}
                    />
                    <ChoicePopover
                        label="Alignment"
                        value={data.align}
                        choices={shapeTextAlignments.map((align) => {
                            const Icon = alignIcons[align];
                            return {
                                value: align,
                                label: `Align ${align}`,
                                content: <Icon className="size-4" />,
                            };
                        })}
                        columns={3}
                        onChange={(align) => update(id, { align: align as ShapeNodeData["align"] })}
                    />
                    <ToolbarButton
                        label="Make text bold"
                        pressed={data.bold}
                        onClick={() => update(id, { bold: !data.bold })}
                    >
                        <Bold />
                    </ToolbarButton>
                    <Divider />
                </>
            )}
            <ToolbarButton
                label={data.locked ? "Unlock shape" : "Lock shape"}
                pressed={data.locked}
                onClick={() => toggleLock(id)}
            >
                {data.locked ? <UnlockKeyhole /> : <LockKeyhole />}
            </ToolbarButton>
            <ToolbarButton label="Delete shape" destructive onClick={() => remove(id)}>
                <Trash2 />
            </ToolbarButton>
        </ToolbarShell>
    );
}

// Toolbar above a selected line
export function ConnectionToolbar({ id, data }: { id: string; data: ConnectionEdgeData }) {
    const update = useDiagramStore((state) => state.updateConnectionEdge);
    const reverse = useDiagramStore((state) => state.reverseConnectionEdge);
    const remove = useDiagramStore((state) => state.deleteEdge);
    const line = data.line;
    const changeLine = (patch: Partial<typeof line>) =>
        update(id, { ...data, line: { ...line, ...patch } });
    const markerChoices = (direction: "start" | "end"): Choice[] =>
        connectionMarkers.map((marker) => ({
            value: marker,
            label: connectionMarkerLabels[marker],
            content: <MarkerPreview marker={marker} direction={direction} />,
        }));

    return (
        <ToolbarShell>
            <ChoicePopover
                label="Color preset"
                value={data.preset}
                choices={edgeColorChoices}
                columns={7}
                onChange={(preset) =>
                    update(id, {
                        ...data,
                        preset: preset as ConnectionEdgeData["preset"],
                        labelColor: null,
                        line: { ...line, color: null },
                        animation: { ...data.animation, color: null, backgroundColor: null },
                    })
                }
            />
            <ChoicePopover
                label="Line shape"
                value={line.shape}
                choices={connectionShapes.map((shape) => {
                    const Icon = shapeIcons[shape];
                    return {
                        value: shape,
                        label: `${capitalize(shape)} line`,
                        content: <Icon className="size-4" />,
                    };
                })}
                columns={3}
                onChange={(shape) => changeLine({ shape: shape as typeof line.shape })}
            />
            <ChoicePopover
                label="Line style"
                value={line.style}
                choices={connectionLineStyles.map((style) => ({
                    value: style,
                    label: `${capitalize(style)} line`,
                    content: <LineStylePreview style={style} />,
                }))}
                columns={3}
                onChange={(style) => changeLine({ style: style as typeof line.style })}
            />
            <Divider />
            <ChoicePopover
                label="Start marker"
                value={line.startMarker}
                choices={markerChoices("start")}
                columns={4}
                onChange={(marker) =>
                    changeLine({ startMarker: marker as typeof line.startMarker })
                }
            />
            <ToolbarButton label="Swap line end" onClick={() => reverse(id)}>
                <ArrowLeftRight />
            </ToolbarButton>
            <ChoicePopover
                label="End marker"
                value={line.endMarker}
                choices={markerChoices("end")}
                columns={4}
                onChange={(marker) => changeLine({ endMarker: marker as typeof line.endMarker })}
            />
            <ToolbarButton
                label="Animate line"
                pressed={data.animation.enabled}
                onClick={() =>
                    update(id, {
                        ...data,
                        animation: data.animation.enabled
                            ? { ...data.animation, enabled: false }
                            : { ...data.animation, enabled: true, mode: "dash" },
                    })
                }
            >
                <Waypoints />
            </ToolbarButton>
            <Divider />
            <ToolbarButton label="Delete connection" destructive onClick={() => remove(id)}>
                <Trash2 />
            </ToolbarButton>
        </ToolbarShell>
    );
}
