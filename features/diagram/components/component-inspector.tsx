"use client";

import { useState } from "react";
import {
    AlignHorizontalJustifyCenter,
    AlignHorizontalJustifyEnd,
    AlignHorizontalJustifyStart,
    AlignVerticalJustifyCenter,
    AlignVerticalJustifyEnd,
    AlignVerticalJustifyStart,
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
    RotateCcw,
    Scan,
    Shapes,
    SlidersHorizontal,
    TextCursorInput,
    Trash2,
    Type,
    type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ColorPicker02 } from "@/components/shadcn-studio/color-picker/color-picker-02";
import { ComponentIconPicker } from "@/features/diagram/nodes/component/component-icon-picker";
import {
    componentPresetColorValues,
    componentPresetSwatches,
} from "@/features/diagram/nodes/component/component-node-appearance";
import { createComponentNodeData } from "@/features/diagram/nodes/component/component-node.factory";
import type {
    ComponentColorValue,
    ComponentNodeAppearance,
    ComponentNode,
    ComponentNodeData,
    ComponentNodeLayout,
    HexColor,
} from "@/features/diagram/nodes/component/component-node.types";
import {
    componentBorderStyles,
    componentBorderWidths,
    componentColorPresets,
    componentIconSizes,
    componentTextSizes,
    componentTextWeights,
} from "@/features/diagram/nodes/component/component-node.types";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import type { ComponentNodeAlignment } from "@/features/diagram/store/diagram-store";
import { EditorPanelHeader } from "./editor-panel-header";

const openSections = ["content", "layout", "background", "border", "icon", "typography"];
const multiSelectionOpenSections = ["arrange", "background", "border", "icon", "typography"];
const inspectorPanelClassName =
    "m-3 flex h-[calc(100%-1.5rem)] min-h-0 flex-col overflow-hidden rounded-xl border bg-sidebar text-sidebar-foreground shadow-md";
const inspectorSwitchClassName =
    "border-border/80 data-unchecked:bg-muted-foreground/30 [&_[data-slot=switch-thumb]]:shadow-sm [&_[data-slot=switch-thumb]]:ring-1 [&_[data-slot=switch-thumb]]:ring-black/10";

function InspectorSection({
    value,
    title,
    icon: Icon,
    children,
}: {
    value: string;
    title: string;
    icon: LucideIcon;
    children: React.ReactNode;
}) {
    return (
        <AccordionItem value={value} className="border-border/70 px-5">
            <AccordionTrigger className="py-4 hover:no-underline">
                <span className="flex items-center gap-2 text-muted-foreground">
                    <Icon aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
                    <span className="text-[11px] leading-none font-semibold tracking-[0.08em] uppercase">
                        {title}
                    </span>
                </span>
            </AccordionTrigger>
            <AccordionContent className="grid gap-4 px-0.5 pb-5">{children}</AccordionContent>
        </AccordionItem>
    );
}

function InspectorSelect({
    label,
    ariaLabel,
    value,
    options,
    onValueChange,
}: {
    label: string;
    ariaLabel?: string;
    value: string;
    options: readonly { value: string; label: string }[];
    onValueChange: (value: string) => void;
}) {
    return (
        <Field className="gap-1.5">
            <FieldLabel className="text-xs text-muted-foreground">{label}</FieldLabel>
            <Select value={value} onValueChange={(next) => next && onValueChange(next)}>
                <SelectTrigger
                    aria-label={ariaLabel}
                    className="w-full border-border bg-background! text-foreground! shadow-xs hover:border-foreground/20"
                >
                    <SelectValue>
                        {options.find((option) => option.value === value)?.label}
                    </SelectValue>
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    );
}

function ColorControl({
    label,
    value,
    suggestedValue,
    onChange,
}: {
    label: string;
    value: ComponentColorValue;
    suggestedValue: string;
    onChange: (value: ComponentColorValue) => void;
}) {
    return (
        <Field className="gap-1.5">
            <FieldLabel className="text-xs text-muted-foreground">{label}</FieldLabel>
            <div className="flex items-center gap-1.5">
                <Popover>
                    <PopoverTrigger
                        render={
                            <Button
                                type="button"
                                variant="outline"
                                className="h-9 min-w-0 flex-1 justify-start gap-2 bg-background px-2 font-normal shadow-xs"
                                aria-label={`Choose ${label.toLowerCase()}`}
                            />
                        }
                    >
                        <span
                            className="size-5 shrink-0 rounded border"
                            style={{ backgroundColor: value ?? suggestedValue }}
                        />
                        <span className="truncate font-mono text-[11px] text-muted-foreground uppercase">
                            {(value ?? suggestedValue).replace("#", "")}
                        </span>
                    </PopoverTrigger>
                    <PopoverContent
                        align="start"
                        side="left"
                        className="w-80 border-0 bg-transparent p-0 shadow-none ring-0"
                    >
                        <ColorPicker02
                            value={value ?? suggestedValue}
                            onValueChange={(next) => onChange(next as HexColor)}
                        />
                    </PopoverContent>
                </Popover>
                <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    className="shadow-xs"
                    disabled={value === null}
                    aria-label={`Reset ${label.toLowerCase()}`}
                    onClick={() => onChange(null)}
                >
                    <RotateCcw className="size-3.5" />
                </Button>
            </div>
        </Field>
    );
}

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
                    Label Text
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
    idPrefix,
    allowLargeText = data.shape !== "circle",
    onAppearanceChange,
    onIconChange,
}: {
    data: ComponentNodeData;
    idPrefix: string;
    allowLargeText?: boolean;
    onAppearanceChange: (patch: Partial<ComponentNodeAppearance>) => void;
    onIconChange?: (icon: ComponentNodeData["icon"]) => void;
}) {
    const presetColors = componentPresetColorValues[data.appearance.preset];

    return (
        <>
            <InspectorSection value="background" title="Color" icon={Palette}>
                <Field className="gap-1.5">
                    <FieldLabel className="text-xs text-muted-foreground">Color preset</FieldLabel>
                    <ToggleGroup
                        value={[data.appearance.preset]}
                        variant="outline"
                        className="flex w-full flex-wrap gap-2"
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
                            <ToggleGroupItem
                                key={preset}
                                value={preset}
                                aria-label={`${preset} color preset`}
                                className="size-9 rounded-lg p-0 data-pressed:border-foreground/20 data-pressed:bg-background data-pressed:shadow-xs"
                            >
                                <span
                                    className={cn(
                                        "size-3.5 rounded-full ring-1 ring-black/8",
                                        componentPresetSwatches[preset],
                                    )}
                                />
                            </ToggleGroupItem>
                        ))}
                    </ToggleGroup>
                </Field>
                <ColorControl
                    label="Fill"
                    value={data.appearance.backgroundColor}
                    suggestedValue={presetColors.backgroundColor}
                    onChange={(backgroundColor) => onAppearanceChange({ backgroundColor })}
                />
            </InspectorSection>
            <InspectorSection value="border" title="Border" icon={Frame}>
                <ColorControl
                    label="Color"
                    value={data.appearance.borderColor}
                    suggestedValue={presetColors.borderColor}
                    onChange={(borderColor) => onAppearanceChange({ borderColor })}
                />
                <div className="grid grid-cols-2 gap-2">
                    <InspectorSelect
                        label="Style"
                        value={data.appearance.borderStyle}
                        options={componentBorderStyles.map((value) => ({
                            value,
                            label: value[0].toUpperCase() + value.slice(1),
                        }))}
                        onValueChange={(borderStyle) =>
                            onAppearanceChange({
                                borderStyle: borderStyle as ComponentNodeAppearance["borderStyle"],
                            })
                        }
                    />
                    <InspectorSelect
                        label="Width"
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
                </div>
                <Field
                    orientation="horizontal"
                    className="rounded-lg border border-border bg-background px-3 py-2.5 shadow-xs"
                >
                    <FieldLabel
                        htmlFor={`${idPrefix}-drop-shadow`}
                        className="text-xs text-foreground"
                    >
                        Use shadow
                    </FieldLabel>
                    <Switch
                        id={`${idPrefix}-drop-shadow`}
                        className={inspectorSwitchClassName}
                        checked={data.appearance.shadow}
                        onCheckedChange={(shadow) => onAppearanceChange({ shadow })}
                    />
                </Field>
            </InspectorSection>
            <InspectorSection value="icon" title="Icon" icon={Shapes}>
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
                <div className="grid grid-cols-2 gap-2">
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
                    />
                </div>
                <Field
                    orientation="horizontal"
                    className="rounded-lg border border-border bg-background px-3 py-2.5 shadow-xs"
                >
                    <FieldLabel
                        htmlFor={`${idPrefix}-icon-transparent-background`}
                        className="text-xs text-foreground"
                    >
                        Use transparent
                    </FieldLabel>
                    <Switch
                        id={`${idPrefix}-icon-transparent-background`}
                        className={inspectorSwitchClassName}
                        checked={data.appearance.iconBackgroundTransparent}
                        onCheckedChange={(iconBackgroundTransparent) =>
                            onAppearanceChange({ iconBackgroundTransparent })
                        }
                    />
                </Field>
            </InspectorSection>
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
    icon: LucideIcon;
}> = [
    { value: "vertical", label: "Icon above text", icon: PanelTop },
    { value: "horizontal", label: "Icon beside text", icon: PanelLeft },
    { value: "text-only", label: "Text only", icon: Type },
    { value: "icon-only", label: "Icon only", icon: Box },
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
                    icon={SlidersHorizontal}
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
                    </InspectorSection>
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
                                        <ToggleGroupItem
                                            key={option.value}
                                            value={option.value}
                                            aria-label={option.label}
                                            title={option.label}
                                            className="h-11 rounded-lg p-0 text-muted-foreground data-pressed:border-primary/30 data-pressed:bg-primary/8 data-pressed:text-primary"
                                            onPressedChange={(pressed) => {
                                                if (pressed) changeLayout(option.value);
                                            }}
                                        >
                                            <LayoutIcon className="size-4" strokeWidth={1.8} />
                                        </ToggleGroupItem>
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
                            <FieldLabel className="text-xs text-muted-foreground">Shape</FieldLabel>
                            <ToggleGroup
                                value={[data.shape]}
                                variant="outline"
                                className={cn(
                                    "grid w-full gap-2",
                                    data.layout === "horizontal" ? "grid-cols-2" : "grid-cols-3",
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
                                            <span className="text-[11px] font-normal">{shape}</span>
                                        </ToggleGroupItem>
                                    );
                                })}
                            </ToggleGroup>
                        </Field>
                    </InspectorSection>
                    <AppearanceSections
                        data={data}
                        idPrefix="component"
                        onAppearanceChange={updateAppearance}
                        onIconChange={(icon) => update(nodeId, { ...data, icon })}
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
];

function MultiSelectionInspector({
    nodes,
    onHide,
}: {
    nodes: ComponentNode[];
    onHide: () => void;
}) {
    const [expandedSections, setExpandedSections] = useState<string[]>(multiSelectionOpenSections);
    const updateAppearance = useDiagramStore((state) => state.updateSelectedComponentAppearance);
    const align = useDiagramStore((state) => state.alignSelectedComponents);
    const remove = useDiagramStore((state) => state.deleteSelection);
    const representative = nodes[0].data;
    const allowLargeText = nodes.every((node) => node.data.shape !== "circle");

    return (
        <div className={inspectorPanelClassName}>
            <div className="border-b">
                <EditorPanelHeader
                    icon={SlidersHorizontal}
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
                        <div className="grid grid-cols-6 gap-1.5">
                            {alignmentActions.map((action) => {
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
                    </InspectorSection>
                    <AppearanceSections
                        data={representative}
                        idPrefix="multi-component"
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
                    icon={SlidersHorizontal}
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
    const selectedNodeIds = useDiagramStore((state) => state.selectedNodeIds);
    const selectedNodes = nodes.filter(
        (node) => selectedNodeIds.includes(node.id) && node.type === "component",
    );
    const selectedNode = selectedNodes[0];

    return (
        <div className="h-full min-w-0">
            {selectedNodes.length > 1 ? (
                <MultiSelectionInspector nodes={selectedNodes} onHide={onHide} />
            ) : selectedNode ? (
                <InspectorEditor
                    nodeId={selectedNode.id}
                    data={selectedNode.data}
                    onHide={onHide}
                />
            ) : (
                <EmptyInspector onHide={onHide} />
            )}
        </div>
    );
}
