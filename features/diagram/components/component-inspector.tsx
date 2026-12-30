"use client";

import Image from "next/image";
import { useState } from "react";
import {
    AlignHorizontalJustifyCenter,
    AlignHorizontalJustifyEnd,
    AlignHorizontalJustifyStart,
    AlignHorizontalSpaceBetween,
    AlignVerticalJustifyCenter,
    AlignVerticalJustifyEnd,
    AlignVerticalJustifyStart,
    AlignVerticalSpaceBetween,
    Box,
    ChevronsDown,
    ChevronsUp,
    Circle,
    Copy,
    Frame,
    LayoutGrid,
    Palette,
    PanelLeft,
    PanelRightClose,
    PanelTop,
    RectangleHorizontal,
    Scan,
    Shapes,
    TextCursorInput,
    Trash2,
    Type,
    type LucideIcon,
    Grid2x2,
} from "lucide-react";
import { cn } from "cn";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { IconShadow } from "@tabler/icons-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ComponentIconPicker } from "@/features/diagram/nodes/component/component-icon-picker";
import { isBrandedComponentIconName } from "@/features/diagram/nodes/component/component-icon-names";
import {
    componentPresetColorValues,
    componentPresetSwatches,
} from "@/features/diagram/nodes/component/component-node-appearance";
import { createComponentNodeData } from "@/features/diagram/nodes/component/component-node.factory";
import type {
    ComponentNodeAppearance,
    ComponentNode,
    ComponentNodeData,
    ComponentNodeLayout,
} from "@/features/diagram/nodes/component/component-node.types";
import {
    componentBorderWidths,
    componentColorPresets,
    componentIconSizes,
    componentTextSizes,
    componentTextWeights,
} from "@/features/diagram/nodes/component/component-node.types";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import type { ComponentNodeAlignment } from "@/features/diagram/store/diagram-store";
import {
    ColorControl,
    InspectorSection,
    InspectorSelect,
    inspectorPanelClassName,
    inspectorIconToggleClassName,
} from "./editor-inspector-controls";
import { borderStyleOptions } from "./border-style-options";
import { EditorPanelHeader } from "./editor-panel-header";
import { ConnectionInspector } from "./connection-inspector";
import { GroupInspector } from "./group-inspector";
import { SequenceInspector } from "./sequence-inspector";
import { ShapeInspector } from "./shape-inspector";
import { TooltipToggle, TooltipToggleGroupItem, capitalize } from "./tooltip-toggle";

const openSections = ["content", "layout", "background", "border", "icon", "typography"];
const multiSelectionOpenSections = ["arrange", "background", "border", "icon", "typography"];
function ContentFields({
    data,
    onChange,
}: {
    data: ComponentNodeData;
    onChange: (data: ComponentNodeData) => void;
}) {
    function commitTitle(input: HTMLInputElement) {
        const next = input.value.trim();
        if (!next) input.value = data.title;
        else if (next !== data.title) onChange({ ...data, title: next });
    }

    function commitDescription(input: HTMLTextAreaElement) {
        const next = input.value.trim();
        if (next !== data.description) onChange({ ...data, description: next });
    }

    return (
        <>
            <Field className="gap-1.5">
                <FieldLabel htmlFor="component-title" className="text-xs text-muted-foreground">
                    {data.umlClass ? "Class name" : data.dbTable ? "Table name" : "Label Text"}
                </FieldLabel>
                <Input
                    key={data.title}
                    id="component-title"
                    defaultValue={data.title}
                    maxLength={80}
                    className="bg-background"
                    onBlur={(event) => commitTitle(event.currentTarget)}
                    onKeyDown={(event) => {
                        if (event.key === "Enter") event.currentTarget.blur();
                        if (event.key === "Escape") {
                            event.currentTarget.value = data.title;
                            event.currentTarget.blur();
                        }
                    }}
                />
            </Field>
            <Field className="gap-1.5">
                <FieldLabel
                    htmlFor="component-description"
                    className="text-xs text-muted-foreground"
                >
                    Metadata
                </FieldLabel>
                <Textarea
                    key={data.description}
                    id="component-description"
                    defaultValue={data.description}
                    maxLength={240}
                    rows={3}
                    placeholder="Give more context for this component..."
                    className="resize-none bg-background"
                    onBlur={(event) => commitDescription(event.currentTarget)}
                />
                <p className="text-[11px] text-muted-foreground">
                    Stored with the node, hidden on canvas.
                </p>
            </Field>
        </>
    );
}

function AppearanceSections({
    data,
    allowLargeText = data.shape !== "circle",
    onAppearanceChange,
    onIconChange,
}: {
    data: ComponentNodeData;
    allowLargeText?: boolean;
    onAppearanceChange: (patch: Partial<ComponentNodeAppearance>) => void;
    onIconChange?: (icon: ComponentNodeData["icon"]) => void;
}) {
    const presetColors = componentPresetColorValues[data.appearance.preset];
    const brandedIcon = Boolean(data.customIcon) || isBrandedComponentIconName(data.icon);

    return (
        <>
            <InspectorSection value="background" title="Color" icon={Palette}>
                <Field className="gap-1.5">
                    <FieldLabel className="text-xs text-muted-foreground">Color preset</FieldLabel>
                    <ToggleGroup
                        value={[data.appearance.preset]}
                        variant="outline"
                        className="grid w-full grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] justify-items-center gap-1.5"
                        onValueChange={(values) => {
                            const preset = values[0] as
                                ComponentNodeAppearance["preset"] | undefined;
                            if (preset)
                                onAppearanceChange({
                                    preset,
                                    backgroundColor: null,
                                    borderColor: null,
                                    iconColor: null,
                                    iconBackgroundColor: null,
                                    textColor: null,
                                });
                        }}
                    >
                        {componentColorPresets.map((preset) => (
                            <TooltipToggleGroupItem
                                key={preset}
                                value={preset}
                                aria-label={`${preset} color preset`}
                                tooltip={capitalize(preset)}
                                className="size-9 rounded-lg p-0 data-pressed:border-foreground/20 data-pressed:bg-accent"
                            >
                                <span
                                    className={cn(
                                        "size-3.5 rounded-full ring-1 ring-black/8",
                                        componentPresetSwatches[preset],
                                    )}
                                />
                            </TooltipToggleGroupItem>
                        ))}
                    </ToggleGroup>
                </Field>
                <ColorControl
                    label="Fill"
                    value={data.appearance.backgroundColor}
                    suggestedValue={presetColors.backgroundColor}
                    onChange={(backgroundColor) => onAppearanceChange({ backgroundColor })}
                    trailing={
                        <TooltipToggle
                            tooltip="Use transparent"
                            variant="outline"
                            size="lg"
                            aria-label="Use transparent"
                            pressed={data.appearance.backgroundTransparent}
                            onPressedChange={(backgroundTransparent) =>
                                onAppearanceChange({ backgroundTransparent })
                            }
                            className={inspectorIconToggleClassName}
                        >
                            <Grid2x2 />
                        </TooltipToggle>
                    }
                />
            </InspectorSection>
            <InspectorSection value="border" title="Border" icon={Frame}>
                <ColorControl
                    label="Color"
                    value={data.appearance.borderColor}
                    suggestedValue={presetColors.borderColor}
                    onChange={(borderColor) => onAppearanceChange({ borderColor })}
                />
                <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                    <InspectorSelect
                        label="Style"
                        ariaLabel="Border style"
                        value={data.appearance.borderStyle}
                        iconOnly
                        options={borderStyleOptions}
                        onValueChange={(borderStyle) =>
                            onAppearanceChange({
                                borderStyle: borderStyle as ComponentNodeAppearance["borderStyle"],
                                // A dashed line reads too faint at one pixel
                                ...(borderStyle === "dashed" && data.appearance.borderWidth < 2
                                    ? { borderWidth: 2 }
                                    : {}),
                            })
                        }
                    />
                    <InspectorSelect
                        label="Width"
                        ariaLabel="Border width"
                        value={String(data.appearance.borderWidth)}
                        options={componentBorderWidths.map((value) => ({
                            value: String(value),
                            label: `${value}px`,
                        }))}
                        onValueChange={(value) =>
                            onAppearanceChange({
                                borderWidth: Number(
                                    value,
                                ) as ComponentNodeAppearance["borderWidth"],
                            })
                        }
                    />
                    <TooltipToggle
                        tooltip="Use shadow"
                        variant="outline"
                        size="lg"
                        aria-label="Use shadow"
                        pressed={data.appearance.shadow}
                        onPressedChange={(shadow) => onAppearanceChange({ shadow })}
                        className={inspectorIconToggleClassName}
                    >
                        <IconShadow />
                    </TooltipToggle>
                </div>
            </InspectorSection>
            {!data.umlClass && !data.dbTable && (
                <InspectorSection value="icon" title="Icon" icon={Shapes}>
                    {data.customIcon ? (
                        <div className="flex items-center gap-2.5 rounded-lg border bg-background p-2 shadow-xs">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted/50">
                                <Image
                                    unoptimized
                                    src={data.customIcon.dataUrl}
                                    alt=""
                                    width={28}
                                    height={28}
                                    className="size-7 object-contain"
                                />
                            </span>
                            <span className="min-w-0 truncate text-xs font-medium">
                                {data.customIcon.name}
                            </span>
                        </div>
                    ) : null}
                    {onIconChange ? (
                        <ComponentIconPicker value={data.icon} onValueChange={onIconChange} />
                    ) : null}
                    <InspectorSelect
                        label="Size"
                        ariaLabel="Icon size"
                        value={data.appearance.iconSize}
                        options={componentIconSizes.map((value) => ({
                            value,
                            label: value === "sm" ? "Small" : value === "md" ? "Medium" : "Large",
                        }))}
                        onValueChange={(iconSize) =>
                            onAppearanceChange({
                                iconSize: iconSize as ComponentNodeAppearance["iconSize"],
                            })
                        }
                    />
                    {!brandedIcon ? (
                        <>
                            <ColorControl
                                label="Color"
                                value={data.appearance.iconColor}
                                suggestedValue={presetColors.iconColor}
                                onChange={(iconColor) => onAppearanceChange({ iconColor })}
                            />
                            <ColorControl
                                label="Background"
                                value={data.appearance.iconBackgroundColor}
                                suggestedValue={presetColors.iconBackgroundColor}
                                onChange={(iconBackgroundColor) =>
                                    onAppearanceChange({ iconBackgroundColor })
                                }
                                trailing={
                                    <TooltipToggle
                                        tooltip="Use transparent"
                                        variant="outline"
                                        size="lg"
                                        aria-label="Use transparent"
                                        pressed={data.appearance.iconBackgroundTransparent}
                                        onPressedChange={(iconBackgroundTransparent) =>
                                            onAppearanceChange({ iconBackgroundTransparent })
                                        }
                                        className={inspectorIconToggleClassName}
                                    >
                                        <Grid2x2 />
                                    </TooltipToggle>
                                }
                            />
                        </>
                    ) : null}
                </InspectorSection>
            )}
            <InspectorSection value="typography" title="Typography" icon={Type}>
                <ColorControl
                    label="Text color"
                    value={data.appearance.textColor}
                    suggestedValue={presetColors.textColor}
                    onChange={(textColor) => onAppearanceChange({ textColor })}
                />
                <div className="grid grid-cols-2 gap-2">
                    <InspectorSelect
                        label="Size"
                        value={data.appearance.textSize}
                        options={componentTextSizes
                            .filter((value) => allowLargeText || value !== "lg")
                            .map((value) => ({
                                value,
                                label:
                                    value === "sm" ? "Small" : value === "md" ? "Medium" : "Large",
                            }))}
                        onValueChange={(textSize) =>
                            onAppearanceChange({
                                textSize: textSize as ComponentNodeAppearance["textSize"],
                            })
                        }
                    />
                    <InspectorSelect
                        label="Weight"
                        value={data.appearance.textWeight}
                        options={componentTextWeights.map((value) => ({
                            value,
                            label: value[0].toUpperCase() + value.slice(1),
                        }))}
                        onValueChange={(textWeight) =>
                            onAppearanceChange({
                                textWeight: textWeight as ComponentNodeAppearance["textWeight"],
                            })
                        }
                    />
                </div>
            </InspectorSection>
        </>
    );
}

const layoutOptions: ReadonlyArray<{
    value: ComponentNodeLayout;
    label: string;
    shortLabel: string;
    icon: LucideIcon;
}> = [
    { value: "vertical", label: "Icon above text", shortLabel: "Stacked", icon: PanelTop },
    { value: "horizontal", label: "Icon beside text", shortLabel: "Inline", icon: PanelLeft },
    { value: "text-only", label: "Text only", shortLabel: "Text", icon: Type },
    { value: "icon-only", label: "Icon only", shortLabel: "Icon", icon: Box },
];

function InspectorEditor({
    nodeId,
    data,
    onHide,
}: {
    nodeId: string;
    data: ComponentNodeData;
    onHide: () => void;
}) {
    const [expandedSections, setExpandedSections] = useState<string[]>(openSections);
    const update = useDiagramStore((state) => state.updateComponentNode);
    const setLayout = useDiagramStore((state) => state.setComponentNodeLayout);
    const fitNode = useDiagramStore((state) => state.fitComponentNode);
    const duplicate = useDiagramStore((state) => state.duplicateComponentNode);
    const remove = useDiagramStore((state) => state.deleteNode);
    const updateAppearance = (patch: Partial<ComponentNodeAppearance>) =>
        update(nodeId, { ...data, appearance: { ...data.appearance, ...patch } });

    function changeLayout(layout: ComponentNodeLayout) {
        setLayout(nodeId, layout);
    }

    const shapeOptions =
        data.layout === "horizontal"
            ? (["rectangle", "none"] as const)
            : (["rectangle", "circle", "none"] as const);

    return (
        <div className={inspectorPanelClassName}>
            <div className="border-b">
                <EditorPanelHeader
                    title="Configuration"
                    actions={
                        <>
                            <div className="flex items-center gap-0.5">
                                <Tooltip>
                                    <TooltipTrigger
                                        render={
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                className="text-muted-foreground hover:text-foreground"
                                                aria-label="Expand all configuration sections"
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
                                                className="text-muted-foreground hover:text-foreground"
                                                aria-label="Collapse all configuration sections"
                                                onClick={() => setExpandedSections([])}
                                            />
                                        }
                                    >
                                        <ChevronsUp />
                                    </TooltipTrigger>
                                    <TooltipContent>Collapse all</TooltipContent>
                                </Tooltip>
                            </div>
                            <Separator
                                orientation="vertical"
                                className="mx-0.5 h-5! self-center! bg-foreground/15"
                            />
                            <div className="flex items-center gap-0.5">
                                <Tooltip>
                                    <TooltipTrigger
                                        render={
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                className="text-muted-foreground hover:text-foreground"
                                                aria-label="Clone node"
                                                onClick={() => duplicate(nodeId)}
                                            />
                                        }
                                    >
                                        <Copy />
                                    </TooltipTrigger>
                                    <TooltipContent>Clone node</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                    <TooltipTrigger
                                        render={
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                aria-label="Delete component"
                                                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                onClick={() => remove(nodeId)}
                                            />
                                        }
                                    >
                                        <Trash2 />
                                    </TooltipTrigger>
                                    <TooltipContent>Delete</TooltipContent>
                                </Tooltip>
                            </div>
                            <Separator
                                orientation="vertical"
                                className="mx-0.5 h-5! self-center! bg-foreground/15"
                            />
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            className="text-muted-foreground hover:text-foreground"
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
                        <ContentFields data={data} onChange={(next) => update(nodeId, next)} />
                        {(data.umlClass || data.dbTable) && (
                            <Button
                                variant="outline"
                                size="sm"
                                className="w-full bg-background"
                                onClick={() => fitNode(nodeId)}
                            >
                                <Scan /> Make it fit
                            </Button>
                        )}
                    </InspectorSection>
                    {!data.umlClass && !data.dbTable && (
                        <InspectorSection value="layout" title="Layout" icon={LayoutGrid}>
                            <Field className="gap-1.5">
                                <FieldLabel className="text-xs text-muted-foreground">
                                    Arrangement
                                </FieldLabel>
                                <ToggleGroup
                                    value={[data.layout]}
                                    variant="outline"
                                    multiple={false}
                                    className="grid w-full grid-cols-4 gap-2"
                                >
                                    {layoutOptions.map((option) => {
                                        const LayoutIcon = option.icon;

                                        return (
                                            <TooltipToggleGroupItem
                                                key={option.value}
                                                value={option.value}
                                                aria-label={option.label}
                                                tooltip={option.label}
                                                className="h-14 flex-col gap-1 rounded-lg p-0 text-muted-foreground data-pressed:border-foreground/20 data-pressed:bg-accent data-pressed:text-foreground"
                                                onPressedChange={(pressed) => {
                                                    if (pressed) changeLayout(option.value);
                                                }}
                                            >
                                                <LayoutIcon className="size-4" strokeWidth={1.8} />
                                                <span className="text-[11px] leading-none font-medium">
                                                    {option.shortLabel}
                                                </span>
                                            </TooltipToggleGroupItem>
                                        );
                                    })}
                                </ToggleGroup>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="mt-1 w-full bg-background"
                                    onClick={() => fitNode(nodeId)}
                                >
                                    <Scan />
                                    Make it fit
                                </Button>
                            </Field>
                            <Field className="gap-1.5">
                                <FieldLabel className="text-xs text-muted-foreground">
                                    Shape
                                </FieldLabel>
                                <ToggleGroup
                                    value={[data.shape]}
                                    variant="outline"
                                    className={cn(
                                        "grid w-full gap-2",
                                        data.layout === "horizontal"
                                            ? "grid-cols-2"
                                            : "grid-cols-3",
                                    )}
                                    onValueChange={(values) => {
                                        const shape = values[0] as
                                            ComponentNodeData["shape"] | undefined;
                                        if (shape)
                                            update(
                                                nodeId,
                                                createComponentNodeData({
                                                    ...data,
                                                    shape,
                                                    appearance: data.appearance,
                                                }),
                                            );
                                    }}
                                >
                                    {shapeOptions.map((shape) => {
                                        const ShapeIcon =
                                            shape === "rectangle"
                                                ? RectangleHorizontal
                                                : shape === "circle"
                                                  ? Circle
                                                  : Box;
                                        return (
                                            <ToggleGroupItem
                                                key={shape}
                                                value={shape}
                                                aria-label={`${shape} frame`}
                                                className="h-14 flex-col gap-1.5 rounded-lg px-2 capitalize data-pressed:border-foreground/20 data-pressed:bg-accent"
                                            >
                                                <ShapeIcon
                                                    className={cn(
                                                        "size-4",
                                                        shape === "none" && "opacity-35",
                                                    )}
                                                />
                                                <span className="text-[11px] font-normal">
                                                    {shape}
                                                </span>
                                            </ToggleGroupItem>
                                        );
                                    })}
                                </ToggleGroup>
                            </Field>
                        </InspectorSection>
                    )}
                    <AppearanceSections
                        data={data}
                        onAppearanceChange={updateAppearance}
                        onIconChange={(icon) =>
                            update(nodeId, { ...data, icon, customIcon: undefined })
                        }
                    />
                </Accordion>
            </ScrollArea>
        </div>
    );
}

const alignmentActions: ReadonlyArray<{
    value: ComponentNodeAlignment;
    label: string;
    icon: LucideIcon;
}> = [
    { value: "left", label: "Align left", icon: AlignHorizontalJustifyStart },
    {
        value: "horizontal-center",
        label: "Align horizontal centers",
        icon: AlignHorizontalJustifyCenter,
    },
    { value: "right", label: "Align right", icon: AlignHorizontalJustifyEnd },
    { value: "top", label: "Align top", icon: AlignVerticalJustifyStart },
    {
        value: "vertical-center",
        label: "Align vertical centers",
        icon: AlignVerticalJustifyCenter,
    },
    { value: "bottom", label: "Align bottom", icon: AlignVerticalJustifyEnd },
] as const;

const distributeActions: ReadonlyArray<{
    value: ComponentNodeAlignment;
    label: string;
    icon: LucideIcon;
}> = [
    {
        value: "distribute-horizontal",
        label: "Distribute horizontal spacing",
        icon: AlignHorizontalSpaceBetween,
    },
    {
        value: "distribute-vertical",
        label: "Distribute vertical spacing",
        icon: AlignVerticalSpaceBetween,
    },
];

function AlignmentGrid() {
    const align = useDiagramStore((state) => state.alignSelectedComponents);
    const canDistribute = useDiagramStore((state) => state.selectedNodeIds.length >= 3);
    const actions = canDistribute ? [...alignmentActions, ...distributeActions] : alignmentActions;

    return (
        <div className="grid grid-cols-6 gap-1.5">
            {actions.map((action) => {
                const Icon = action.icon;
                return (
                    <Tooltip key={action.value}>
                        <TooltipTrigger
                            render={
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon-lg"
                                    className="w-full bg-background text-muted-foreground shadow-xs hover:text-foreground"
                                    aria-label={action.label}
                                    onClick={() => align(action.value)}
                                />
                            }
                        >
                            <Icon />
                        </TooltipTrigger>
                        <TooltipContent>{action.label}</TooltipContent>
                    </Tooltip>
                );
            })}
        </div>
    );
}

function MixedSelectionInspector({ count, onHide }: { count: number; onHide: () => void }) {
    const remove = useDiagramStore((state) => state.deleteSelection);

    return (
        <div className={inspectorPanelClassName}>
            <div className="border-b">
                <EditorPanelHeader
                    title={`${count} selected`}
                    actions={
                        <>
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Delete selected components"
                                            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                            onClick={remove}
                                        />
                                    }
                                >
                                    <Trash2 />
                                </TooltipTrigger>
                                <TooltipContent>Delete selected</TooltipContent>
                            </Tooltip>
                            <Separator
                                orientation="vertical"
                                className="mx-0.5 h-5! self-center! bg-foreground/15"
                            />
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            className="text-muted-foreground hover:text-foreground"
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
                <Accordion defaultValue={["arrange"]} multiple>
                    <InspectorSection value="arrange" title="Arrange" icon={LayoutGrid}>
                        <AlignmentGrid />
                    </InspectorSection>
                </Accordion>
            </ScrollArea>
        </div>
    );
}

function MultiSelectionInspector({
    nodes,
    onHide,
}: {
    nodes: ComponentNode[];
    onHide: () => void;
}) {
    const [expandedSections, setExpandedSections] = useState<string[]>(multiSelectionOpenSections);
    const updateAppearance = useDiagramStore((state) => state.updateSelectedComponentAppearance);
    const remove = useDiagramStore((state) => state.deleteSelection);
    const representative = nodes[0].data;
    const allowLargeText = nodes.every((node) => node.data.shape !== "circle");

    return (
        <div className={inspectorPanelClassName}>
            <div className="border-b">
                <EditorPanelHeader
                    title={`${nodes.length} selected`}
                    actions={
                        <>
                            <div className="flex items-center gap-0.5">
                                <Tooltip>
                                    <TooltipTrigger
                                        render={
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                className="text-muted-foreground hover:text-foreground"
                                                aria-label="Expand all configuration sections"
                                                onClick={() =>
                                                    setExpandedSections(multiSelectionOpenSections)
                                                }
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
                                                className="text-muted-foreground hover:text-foreground"
                                                aria-label="Collapse all configuration sections"
                                                onClick={() => setExpandedSections([])}
                                            />
                                        }
                                    >
                                        <ChevronsUp />
                                    </TooltipTrigger>
                                    <TooltipContent>Collapse all</TooltipContent>
                                </Tooltip>
                            </div>
                            <Separator
                                orientation="vertical"
                                className="mx-0.5 h-5! self-center! bg-foreground/15"
                            />
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Delete selected components"
                                            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                            onClick={remove}
                                        />
                                    }
                                >
                                    <Trash2 />
                                </TooltipTrigger>
                                <TooltipContent>Delete selected</TooltipContent>
                            </Tooltip>
                            <Separator
                                orientation="vertical"
                                className="mx-0.5 h-5! self-center! bg-foreground/15"
                            />
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            className="text-muted-foreground hover:text-foreground"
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
                    <InspectorSection value="arrange" title="Arrange" icon={LayoutGrid}>
                        <AlignmentGrid />
                    </InspectorSection>
                    <AppearanceSections
                        data={representative}
                        allowLargeText={allowLargeText}
                        onAppearanceChange={updateAppearance}
                    />
                </Accordion>
            </ScrollArea>
        </div>
    );
}

function EmptyInspector({ onHide }: { onHide: () => void }) {
    return (
        <aside className={inspectorPanelClassName}>
            <div className="border-b">
                <EditorPanelHeader
                    title="Configuration"
                    actions={
                        <Tooltip>
                            <TooltipTrigger
                                render={
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        className="text-muted-foreground hover:text-foreground"
                                        aria-label="Hide configuration panel"
                                        onClick={onHide}
                                    />
                                }
                            >
                                <PanelRightClose />
                            </TooltipTrigger>
                            <TooltipContent>Hide panel</TooltipContent>
                        </Tooltip>
                    }
                />
            </div>
            <div className="flex flex-1 flex-col items-center justify-center px-7 text-center">
                <span className="mb-3 flex size-10 items-center justify-center rounded-xl border bg-background text-muted-foreground shadow-xs">
                    <Box className="size-4.5" />
                </span>
                <p className="text-sm font-medium">Select a component</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Choose a node on the canvas to customize its content and appearance.
                </p>
            </div>
        </aside>
    );
}

export function ComponentInspector({ onHide }: { onHide: () => void }) {
    const nodes = useDiagramStore((state) => state.document.nodes);
    const edges = useDiagramStore((state) => state.document.edges);
    const selectedNodeIds = useDiagramStore((state) => state.selectedNodeIds);
    const selectedEdgeIds = useDiagramStore((state) => state.selectedEdgeIds);
    const selectedNodes = nodes.filter(
        (node): node is ComponentNode =>
            selectedNodeIds.includes(node.id) && node.type === "component",
    );
    const selectedNode = selectedNodes[0];
    const selectedGroup =
        selectedNodeIds.length === 1
            ? nodes.find((node) => node.id === selectedNodeIds[0] && node.type === "group")
            : undefined;
    const selectedShape =
        selectedNodeIds.length === 1
            ? nodes.find((node) => node.id === selectedNodeIds[0] && node.type === "shape")
            : undefined;
    const selectedSequence =
        selectedNodeIds.length === 1
            ? nodes.find((node) => node.id === selectedNodeIds[0] && node.type === "sequence")
            : undefined;
    // Groups, shapes and sequences have no multi-edit panel, so any mix with them is only a count.
    const selectedGroupCount = nodes.filter(
        (node) =>
            (node.type === "group" || node.type === "shape" || node.type === "sequence") &&
            selectedNodeIds.includes(node.id),
    ).length;
    const selectedEdge = edges.find((edge) => selectedEdgeIds.includes(edge.id));

    return (
        <div className="h-full min-w-0">
            {selectedGroupCount > 0 && selectedNodeIds.length > 1 ? (
                <MixedSelectionInspector count={selectedNodeIds.length} onHide={onHide} />
            ) : selectedNodes.length > 1 ? (
                <MultiSelectionInspector nodes={selectedNodes} onHide={onHide} />
            ) : selectedNode ? (
                <InspectorEditor
                    nodeId={selectedNode.id}
                    data={selectedNode.data}
                    onHide={onHide}
                />
            ) : selectedGroup?.type === "group" ? (
                <GroupInspector node={selectedGroup} onHide={onHide} />
            ) : selectedShape?.type === "shape" ? (
                <ShapeInspector node={selectedShape} onHide={onHide} />
            ) : selectedSequence?.type === "sequence" ? (
                <SequenceInspector node={selectedSequence} onHide={onHide} />
            ) : selectedEdge ? (
                <ConnectionInspector edge={selectedEdge} onHide={onHide} />
            ) : (
                <EmptyInspector onHide={onHide} />
            )}
        </div>
    );
}
