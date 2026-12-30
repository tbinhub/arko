"use client";

import { useState } from "react";
import {
    ArrowLeftRight,
    Ban,
    Box,
    Ellipsis,
    ChevronsDown,
    ChevronsUp,
    Gauge,
    GitBranch,
    Minus,
    PanelRightClose,
    Rabbit,
    Snail,
    Sparkles,
    Spline,
    TextCursorInput,
    Trash2,
    Type,
} from "lucide-react";
import { cn } from "cn";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
    connectionPresetColorValues,
    connectionPresetSwatches,
} from "@/features/diagram/edges/connection/connection-edge-appearance";
import type {
    ConnectionEdge,
    ConnectionEdgeData,
} from "@/features/diagram/edges/connection/connection-edge.types";
import { CrowFootShape, isCrowFootMarker } from "@/features/diagram/edges/connection/crow-foot";
import {
    connectionAnimationSpeeds,
    connectionColorPresets,
    connectionLineStyles,
    connectionLineWidths,
    connectionMarkerLabels,
    connectionMarkers,
    multiplicities,
    connectionShapes,
} from "@/features/diagram/edges/connection/connection-edge.types";
import {
    CUSTOM_RELATIONSHIP,
    applyRelationship,
    matchRelationship,
    relationshipOptions,
    type RelationshipKind,
} from "@/features/diagram/edges/connection/relationship-presets";
import { ComponentIconPicker } from "@/features/diagram/nodes/component/component-icon-picker";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import {
    ColorControl,
    InspectorSection,
    InspectorSelect,
    inspectorPanelClassName,
} from "./editor-inspector-controls";
import { EditorPanelHeader } from "./editor-panel-header";
import { TooltipToggleGroupItem, capitalize } from "./tooltip-toggle";

import { ForeignKeySettings } from "./foreign-key-settings";
const openSections = ["foreign", "content", "line", "animation"];
const shapeIcons = {
    straight: Minus,
    "smooth-step": GitBranch,
    bezier: Spline,
} as const;

function LineWidthPreview({ width }: { width: number }) {
    return (
        <svg viewBox="0 0 20 16" className="size-4 text-muted-foreground" aria-hidden="true">
            <path
                d="M2 8H18"
                fill="none"
                stroke="currentColor"
                strokeWidth={width}
                strokeLinecap="round"
            />
        </svg>
    );
}

export function LineStylePreview({ style }: { style: ConnectionEdgeData["line"]["style"] }) {
    const dashArray = style === "dashed" ? "5 3" : style === "dotted" ? "1 3" : undefined;
    return (
        <svg viewBox="0 0 20 16" className="size-4 text-muted-foreground" aria-hidden="true">
            <path
                d="M2 8H18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeDasharray={dashArray}
                strokeLinecap="round"
            />
        </svg>
    );
}

export function MarkerPreview({
    marker,
    direction,
}: {
    marker: ConnectionEdgeData["line"]["startMarker"];
    direction: "start" | "end";
}) {
    const transform = direction === "start" ? "translate(20 0) scale(-1 1)" : undefined;
    return (
        <svg viewBox="0 0 20 16" className="size-4 text-muted-foreground" aria-hidden="true">
            <g transform={transform}>
                {isCrowFootMarker(marker) ? (
                    <g transform="translate(0 1.33) scale(0.8333)">
                        <path d="M0 8H14" fill="none" stroke="currentColor" strokeWidth="1.5" />
                        <CrowFootShape marker={marker} color="currentColor" />
                    </g>
                ) : (
                    <path d="M2 8H15" fill="none" stroke="currentColor" strokeWidth="1.5" />
                )}
                {marker === "triangle-open" && (
                    <path
                        d="M9 3L18 8L9 13Z"
                        fill="var(--background)"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                )}
                {marker === "diamond-open" && (
                    <path
                        d="M13 3L19 8L13 13L7 8Z"
                        fill="var(--background)"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                )}
                {marker === "arrow" ? (
                    <path
                        d="M11 4.5L16 8L11 11.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                ) : null}
                {marker === "arrow-closed" ? (
                    <path d="M10.5 3.75L17 8L10.5 12.25Z" fill="currentColor" />
                ) : null}
                {marker === "circle" ? <circle cx="15" cy="8" r="3" fill="currentColor" /> : null}
                {marker === "diamond" ? (
                    <path d="M15 3.5L19 8L15 12.5L11 8Z" fill="currentColor" />
                ) : null}
            </g>
        </svg>
    );
}

const animationTypes = [
    { value: "off", label: "Off", tooltip: "Off", Icon: Ban },
    { value: "icon", label: "Icon", tooltip: "Icon", Icon: Box },
    { value: "text", label: "Text", tooltip: "Text", Icon: Type },
    { value: "dash", label: "Dash", tooltip: "Only dash", Icon: Ellipsis },
] as const;

function titleCase(value: string) {
    return value
        .split("-")
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join(" ");
}

export function ConnectionInspector({
    edge,
    onHide,
}: {
    edge: ConnectionEdge;
    onHide: () => void;
}) {
    const [expandedSections, setExpandedSections] = useState<string[]>(openSections);
    const update = useDiagramStore((state) => state.updateConnectionEdge);
    const reverse = useDiagramStore((state) => state.reverseConnectionEdge);
    const remove = useDiagramStore((state) => state.deleteEdge);
    // Two classes or two tables at the ends make this a UML or ERD relationship.
    const relationshipKind = useDiagramStore((state): RelationshipKind | null => {
        const kindOf = (id: string) => {
            const node = state.document.nodes.find((item) => item.id === id);
            if (node?.type !== "component") return null;
            return node.data.umlClass ? "uml" : node.data.dbTable ? "erd" : null;
        };
        const kind = kindOf(edge.source);
        return kind && kind === kindOf(edge.target) ? kind : null;
    });
    const data = edge.data;
    const preset = connectionPresetColorValues[data.preset];
    const animationType = data.animation.enabled ? data.animation.mode : "off";

    function change(patch: Partial<ConnectionEdgeData>) {
        update(edge.id, { ...data, ...patch });
    }

    function changeLine(patch: Partial<ConnectionEdgeData["line"]>) {
        change({ line: { ...data.line, ...patch } });
    }

    function changeAnimation(patch: Partial<ConnectionEdgeData["animation"]>) {
        change({ animation: { ...data.animation, ...patch } });
    }

    return (
        <aside className={inspectorPanelClassName}>
            <div className="border-b">
                <EditorPanelHeader
                    title="Configuration"
                    actions={
                        <>
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Expand all connection sections"
                                            onClick={() => setExpandedSections(openSections)}
                                        />
                                    }
                                >
                                    <ChevronsDown />
                                </TooltipTrigger>
                                <TooltipContent>Expand all</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Collapse all connection sections"
                                            onClick={() => setExpandedSections([])}
                                        />
                                    }
                                >
                                    <ChevronsUp />
                                </TooltipTrigger>
                                <TooltipContent>Collapse all</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Delete connection"
                                            onClick={() => remove(edge.id)}
                                        />
                                    }
                                >
                                    <Trash2 />
                                </TooltipTrigger>
                                <TooltipContent>Delete connection</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Hide configuration panel"
                                            onClick={onHide}
                                        />
                                    }
                                >
                                    <PanelRightClose />
                                </TooltipTrigger>
                                <TooltipContent>Hide panel</TooltipContent>
                            </Tooltip>
                        </>
                    }
                />
            </div>
            <ScrollArea className="min-h-0 flex-1">
                <Accordion value={expandedSections} onValueChange={setExpandedSections} multiple>
                    <InspectorSection value="content" title="Content" icon={TextCursorInput}>
                        <Field className="gap-1.5">
                            <FieldLabel
                                htmlFor="connection-label"
                                className="text-xs text-muted-foreground"
                            >
                                Label Text
                            </FieldLabel>
                            <Input
                                key={data.label}
                                id="connection-label"
                                defaultValue={data.label}
                                maxLength={80}
                                placeholder="Give label for this arrow..."
                                className="bg-background"
                                onBlur={(event) => {
                                    const label = event.currentTarget.value.trim();
                                    if (label !== data.label) change({ label });
                                }}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") event.currentTarget.blur();
                                    if (event.key === "Escape") {
                                        event.currentTarget.value = data.label;
                                        event.currentTarget.blur();
                                    }
                                }}
                            />
                        </Field>
                        <Field className="gap-1.5">
                            <FieldLabel
                                htmlFor="connection-metadata"
                                className="text-xs text-muted-foreground"
                            >
                                Metadata
                            </FieldLabel>
                            <Textarea
                                key={data.metadata}
                                id="connection-metadata"
                                defaultValue={data.metadata}
                                maxLength={240}
                                rows={3}
                                placeholder="Give more context for this component..."
                                className="resize-none bg-background"
                                onBlur={(event) => {
                                    const metadata = event.currentTarget.value.trim();
                                    if (metadata !== data.metadata) change({ metadata });
                                }}
                            />
                            <p className="text-[11px] text-muted-foreground">
                                Stored with the connection, hidden on canvas.
                            </p>
                        </Field>
                        <Field className="gap-1.5">
                            <FieldLabel className="text-xs text-muted-foreground">
                                Color preset
                            </FieldLabel>
                            <ToggleGroup
                                value={[data.preset]}
                                variant="outline"
                                className="grid w-full grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] justify-items-center gap-1.5"
                                onValueChange={(values) => {
                                    const preset = values[0] as
                                        ConnectionEdgeData["preset"] | undefined;
                                    if (!preset) return;
                                    change({
                                        preset,
                                        labelColor: null,
                                        line: { ...data.line, color: null },
                                        animation: {
                                            ...data.animation,
                                            color: null,
                                            backgroundColor: null,
                                        },
                                    });
                                }}
                            >
                                {connectionColorPresets.map((value) => (
                                    <TooltipToggleGroupItem
                                        key={value}
                                        value={value}
                                        aria-label={`${value} connection color preset`}
                                        tooltip={capitalize(value)}
                                        className="size-9 rounded-lg p-0 data-pressed:border-foreground/20 data-pressed:bg-accent"
                                    >
                                        <span
                                            className={cn(
                                                "size-3.5 rounded-full ring-1 ring-black/8",
                                                connectionPresetSwatches[value],
                                            )}
                                        />
                                    </TooltipToggleGroupItem>
                                ))}
                            </ToggleGroup>
                        </Field>
                        <ColorControl
                            label="Label color"
                            value={data.labelColor}
                            suggestedValue={preset.labelColor}
                            onChange={(labelColor) => change({ labelColor })}
                        />
                    </InspectorSection>

                    {relationshipKind === "erd" && (
                        <ForeignKeySettings
                            edge={edge}
                            onChange={(foreignKey) => change({ foreignKey })}
                        />
                    )}
                    <InspectorSection value="line" title="Line Style" icon={GitBranch}>
                        {relationshipKind && (
                            <InspectorSelect
                                label="Relationship"
                                ariaLabel="Relationship"
                                value={matchRelationship(relationshipKind, data.line)}
                                options={relationshipOptions(relationshipKind)}
                                onValueChange={(value) => {
                                    if (value === CUSTOM_RELATIONSHIP) return;
                                    change({
                                        line: applyRelationship(relationshipKind, data.line, value),
                                    });
                                }}
                            />
                        )}
                        <Field className="gap-1.5">
                            <FieldLabel className="text-xs text-muted-foreground">Shape</FieldLabel>
                            <ToggleGroup
                                value={[data.line.shape]}
                                variant="outline"
                                className="grid grid-cols-3 gap-2"
                                onValueChange={(values) => {
                                    const shape = values[0] as
                                        ConnectionEdgeData["line"]["shape"] | undefined;
                                    if (shape) changeLine({ shape });
                                }}
                            >
                                {connectionShapes.map((shape) => {
                                    const ShapeIcon = shapeIcons[shape];
                                    return (
                                        <TooltipToggleGroupItem
                                            key={shape}
                                            value={shape}
                                            aria-label={`${titleCase(shape)} connection shape`}
                                            tooltip={titleCase(shape)}
                                            className="h-12 rounded-lg data-pressed:border-foreground/20 data-pressed:bg-accent"
                                        >
                                            <ShapeIcon className="size-4" />
                                        </TooltipToggleGroupItem>
                                    );
                                })}
                            </ToggleGroup>
                        </Field>
                        <ColorControl
                            label="Color"
                            value={data.line.color}
                            suggestedValue={preset.lineColor}
                            onChange={(color) => changeLine({ color })}
                        />
                        <div className="grid grid-cols-2 gap-2">
                            <InspectorSelect
                                label="Width"
                                ariaLabel="Connection width"
                                value={String(data.line.width)}
                                options={connectionLineWidths.map((value) => ({
                                    value: String(value),
                                    label: value === 1 ? "Thin" : value === 2 ? "Medium" : "Thick",
                                    icon: <LineWidthPreview width={value} />,
                                }))}
                                onValueChange={(value) =>
                                    changeLine({
                                        width: Number(value) as ConnectionEdgeData["line"]["width"],
                                    })
                                }
                            />
                            <InspectorSelect
                                label="Style"
                                ariaLabel="Connection line style"
                                value={data.line.style}
                                options={connectionLineStyles.map((value) => ({
                                    value,
                                    label: titleCase(value),
                                    icon: <LineStylePreview style={value} />,
                                }))}
                                onValueChange={(style) =>
                                    changeLine({
                                        style: style as ConnectionEdgeData["line"]["style"],
                                    })
                                }
                            />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <InspectorSelect
                                label="Start"
                                ariaLabel="Start marker"
                                value={data.line.startMarker}
                                iconOnly
                                options={connectionMarkers.map((value) => ({
                                    value,
                                    label: connectionMarkerLabels[value],
                                    icon: <MarkerPreview marker={value} direction="start" />,
                                }))}
                                onValueChange={(startMarker) =>
                                    changeLine({
                                        startMarker:
                                            startMarker as ConnectionEdgeData["line"]["startMarker"],
                                    })
                                }
                            />
                            <InspectorSelect
                                label="End"
                                ariaLabel="End marker"
                                value={data.line.endMarker}
                                iconOnly
                                options={connectionMarkers.map((value) => ({
                                    value,
                                    label: connectionMarkerLabels[value],
                                    icon: <MarkerPreview marker={value} direction="end" />,
                                }))}
                                onValueChange={(endMarker) =>
                                    changeLine({
                                        endMarker:
                                            endMarker as ConnectionEdgeData["line"]["endMarker"],
                                    })
                                }
                            />
                            <Field className="gap-1.5">
                                <FieldLabel className="text-xs whitespace-nowrap text-muted-foreground">
                                    Other direction
                                </FieldLabel>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="lg"
                                    className="w-full bg-background px-2 shadow-xs"
                                    aria-label="Other direction"
                                    onClick={() => reverse(edge.id)}
                                >
                                    <ArrowLeftRight />
                                </Button>
                            </Field>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {(["startMultiplicity", "endMultiplicity"] as const).map((key) => {
                                const label =
                                    key === "startMultiplicity"
                                        ? "Start multiplicity"
                                        : "End multiplicity";
                                return (
                                    <InspectorSelect
                                        key={key}
                                        label={label}
                                        ariaLabel={label}
                                        value={data.line[key] ?? "None"}
                                        options={["None", ...multiplicities].map((value) => ({
                                            value,
                                            label: value,
                                        }))}
                                        onValueChange={(value) =>
                                            changeLine({
                                                [key]: value === "None" ? undefined : value,
                                            })
                                        }
                                    />
                                );
                            })}
                        </div>
                    </InspectorSection>
                    <InspectorSection value="animation" title="Animation" icon={Sparkles}>
                        <Field className="gap-1.5">
                            <FieldLabel className="text-xs text-muted-foreground">Type</FieldLabel>
                            <ToggleGroup
                                value={[animationType]}
                                variant="outline"
                                className="grid grid-cols-4 gap-2"
                                onValueChange={(values) => {
                                    const type = values[0] as
                                        "off" | ConnectionEdgeData["animation"]["mode"] | undefined;
                                    if (!type) return;
                                    changeAnimation(
                                        type === "off"
                                            ? { enabled: false }
                                            : { enabled: true, mode: type },
                                    );
                                }}
                            >
                                {animationTypes.map(({ value, label, tooltip, Icon }) => (
                                    <TooltipToggleGroupItem
                                        key={value}
                                        value={value}
                                        aria-label={`${tooltip} animation`}
                                        tooltip={tooltip}
                                        className="h-14 flex-col gap-1 rounded-lg px-1 text-xs data-pressed:border-foreground/20 data-pressed:bg-accent"
                                    >
                                        <Icon />
                                        {label}
                                    </TooltipToggleGroupItem>
                                ))}
                            </ToggleGroup>
                        </Field>
                        {data.animation.enabled ? (
                            <>
                                {data.animation.mode === "icon" ? (
                                    <ComponentIconPicker
                                        value={data.animation.icon}
                                        onValueChange={(icon) => changeAnimation({ icon })}
                                    />
                                ) : null}
                                {data.animation.mode === "text" ? (
                                    <Field className="gap-1.5">
                                        <FieldLabel
                                            htmlFor="connection-animation-text"
                                            className="text-xs text-muted-foreground"
                                        >
                                            Animation text
                                        </FieldLabel>
                                        <Input
                                            key={data.animation.text}
                                            id="connection-animation-text"
                                            defaultValue={data.animation.text}
                                            maxLength={24}
                                            placeholder="DATA"
                                            className="bg-background"
                                            onBlur={(event) => {
                                                const text = event.currentTarget.value.trim();
                                                if (text !== data.animation.text)
                                                    changeAnimation({ text });
                                            }}
                                            onKeyDown={(event) => {
                                                if (event.key === "Enter")
                                                    event.currentTarget.blur();
                                            }}
                                        />
                                    </Field>
                                ) : null}
                                <Field className="gap-1.5">
                                    <FieldLabel className="text-xs text-muted-foreground">
                                        Speed
                                    </FieldLabel>
                                    <ToggleGroup
                                        value={[data.animation.speed]}
                                        variant="outline"
                                        className="grid w-full grid-cols-3 gap-2"
                                        onValueChange={(values) => {
                                            const speed = values[0] as
                                                | ConnectionEdgeData["animation"]["speed"]
                                                | undefined;
                                            if (speed) changeAnimation({ speed });
                                        }}
                                    >
                                        {connectionAnimationSpeeds.map((value) => (
                                            <TooltipToggleGroupItem
                                                key={value}
                                                value={value}
                                                aria-label={`${titleCase(value)} animation speed`}
                                                tooltip={titleCase(value)}
                                                className="h-10 rounded-lg data-pressed:border-foreground/20 data-pressed:bg-accent"
                                            >
                                                {value === "slow" ? (
                                                    <Snail />
                                                ) : value === "fast" ? (
                                                    <Rabbit />
                                                ) : (
                                                    <Gauge />
                                                )}
                                                {titleCase(value)}
                                            </TooltipToggleGroupItem>
                                        ))}
                                    </ToggleGroup>
                                </Field>
                                {data.animation.mode === "dash" ? null : (
                                    <>
                                        <ColorControl
                                            label="Color"
                                            value={data.animation.color}
                                            suggestedValue={preset.animationColor}
                                            onChange={(color) => changeAnimation({ color })}
                                        />
                                        <ColorControl
                                            label="Background"
                                            value={data.animation.backgroundColor}
                                            suggestedValue={preset.animationBackgroundColor}
                                            onChange={(backgroundColor) =>
                                                changeAnimation({ backgroundColor })
                                            }
                                        />
                                    </>
                                )}
                            </>
                        ) : null}
                    </InspectorSection>
                </Accordion>
            </ScrollArea>
        </aside>
    );
}
