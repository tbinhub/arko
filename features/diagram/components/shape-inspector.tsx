"use client";

import { useState } from "react";
import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    LockKeyhole,
    Palette,
    PanelRightClose,
    Frame,
    Grid2x2,
    Shapes,
    Trash2,
    TypeOutline,
    UnlockKeyhole,
} from "lucide-react";
import { cn } from "cn";
import { Accordion } from "@/components/ui/accordion";
import { Field, FieldLabel } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { IconShadow } from "@tabler/icons-react";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup } from "@/components/ui/toggle-group";
import {
    componentPresetColorValues,
    componentPresetSwatches,
} from "@/features/diagram/nodes/component/component-node-appearance";
import {
    componentBorderWidths,
    componentColorPresets,
    type ComponentBorderStyle,
    type ComponentBorderWidth,
} from "@/features/diagram/nodes/component/component-node.types";
import type { ShapeNodeData } from "@/features/diagram/nodes/shape/shape-node.types";
import { ShapeGlyph } from "@/features/diagram/nodes/shape/shape-glyph";
import {
    SHAPE_TEXT_MAX_LENGTH,
    shapeFontSizes,
    shapeKindDefinitions,
    shapeKinds,
    shapeTextAlignments,
    type ShapeFontSize,
    type ShapeKind,
    type ShapeTextAlignment,
} from "@/features/diagram/nodes/shape/shape-node.constants";
import type { ShapeNode } from "@/features/diagram/nodes/shape/shape-node.types";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import {
    ColorControl,
    InspectorSection,
    InspectorSelect,
    inspectorIconToggleClassName,
    inspectorPanelClassName,
} from "./editor-inspector-controls";
import { borderStyleOptions } from "./border-style-options";
import { EditorPanelHeader } from "./editor-panel-header";
import { HeaderButton } from "./group-inspector";
import { TooltipToggle, TooltipToggleGroupItem, capitalize } from "./tooltip-toggle";

const openSections = ["content", "style", "border", "color"];
const fontSizeLabels: Record<ShapeFontSize, string> = { sm: "S", md: "M", lg: "L", xl: "XL" };
const fontSizeNames: Record<ShapeFontSize, string> = {
    sm: "Small",
    md: "Medium",
    lg: "Large",
    xl: "Extra large",
};
const alignIcons = { left: AlignLeft, center: AlignCenter, right: AlignRight } as const;

export function ShapeInspector({ node, onHide }: { node: ShapeNode; onHide: () => void }) {
    const [expandedSections, setExpandedSections] = useState<string[]>(openSections);
    const updateShape = useDiagramStore((state) => state.updateShapeNode);
    const toggleLock = useDiagramStore((state) => state.toggleComponentNodeLock);
    const deleteSelection = useDiagramStore((state) => state.deleteSelection);
    const { data } = node;
    const title = shapeKindDefinitions[data.kind].label;
    const isText = data.kind === "text";
    const presetColors = componentPresetColorValues[data.preset];

    return (
        <div className={inspectorPanelClassName}>
            <div className="border-b">
                <EditorPanelHeader
                    title="Configuration"
                    actions={
                        <>
                            <div className="flex items-center gap-0.5">
                                <HeaderButton
                                    label={data.locked ? `Unlock ${title}` : `Lock ${title}`}
                                    onClick={() => toggleLock(node.id)}
                                >
                                    {data.locked ? <UnlockKeyhole /> : <LockKeyhole />}
                                </HeaderButton>
                                <HeaderButton
                                    label={`Delete ${title}`}
                                    destructive
                                    onClick={deleteSelection}
                                >
                                    <Trash2 />
                                </HeaderButton>
                            </div>
                            <Separator
                                orientation="vertical"
                                className="mx-0.5 h-5! self-center! bg-foreground/15"
                            />
                            <HeaderButton label="Hide configuration panel" onClick={onHide}>
                                <PanelRightClose />
                            </HeaderButton>
                        </>
                    }
                />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
                <Accordion value={expandedSections} onValueChange={setExpandedSections} multiple>
                    <InspectorSection value="content" title="Content" icon={TypeOutline}>
                        <Field className="gap-1.5">
                            <FieldLabel
                                htmlFor="shape-text"
                                className="text-xs text-muted-foreground"
                            >
                                Content
                            </FieldLabel>
                            <Textarea
                                key={data.text}
                                id="shape-text"
                                defaultValue={data.text}
                                maxLength={SHAPE_TEXT_MAX_LENGTH}
                                rows={4}
                                placeholder="Write something..."
                                className="field-sizing-fixed w-full min-w-0 resize-none bg-background"
                                onBlur={(event) =>
                                    updateShape(node.id, { text: event.currentTarget.value })
                                }
                            />
                        </Field>
                        <Field className="gap-1.5">
                            <FieldLabel className="text-xs text-muted-foreground">
                                Font size
                            </FieldLabel>
                            <ToggleGroup
                                value={[data.fontSize]}
                                variant="outline"
                                className="grid w-full grid-cols-4"
                                onValueChange={(values) => {
                                    const fontSize = values[0] as ShapeFontSize | undefined;
                                    if (fontSize) updateShape(node.id, { fontSize });
                                }}
                            >
                                {shapeFontSizes.map((size) => (
                                    <TooltipToggleGroupItem
                                        key={size}
                                        value={size}
                                        aria-label={`Font size ${fontSizeLabels[size]}`}
                                        tooltip={fontSizeNames[size]}
                                        className="text-xs"
                                    >
                                        {fontSizeLabels[size]}
                                    </TooltipToggleGroupItem>
                                ))}
                            </ToggleGroup>
                        </Field>
                        <Field className="gap-1.5">
                            <FieldLabel className="text-xs text-muted-foreground">
                                Alignment
                            </FieldLabel>
                            <ToggleGroup
                                value={[data.align]}
                                variant="outline"
                                className="grid w-full grid-cols-3"
                                onValueChange={(values) => {
                                    const align = values[0] as ShapeTextAlignment | undefined;
                                    if (align) updateShape(node.id, { align });
                                }}
                            >
                                {shapeTextAlignments.map((align) => {
                                    const Icon = alignIcons[align];
                                    return (
                                        <TooltipToggleGroupItem
                                            key={align}
                                            value={align}
                                            aria-label={`Align ${align}`}
                                            tooltip={`Align ${align}`}
                                        >
                                            <Icon className="size-4" />
                                        </TooltipToggleGroupItem>
                                    );
                                })}
                            </ToggleGroup>
                        </Field>
                        <ColorControl
                            label="Text color"
                            value={data.textColor}
                            suggestedValue={presetColors.textColor}
                            onChange={(textColor) => updateShape(node.id, { textColor })}
                            trailing={
                                <TooltipToggle
                                    tooltip="Bold"
                                    variant="outline"
                                    size="lg"
                                    aria-label="Bold"
                                    pressed={data.bold}
                                    onPressedChange={(bold) => updateShape(node.id, { bold })}
                                    className={cn(
                                        inspectorIconToggleClassName,
                                        "text-sm font-bold",
                                    )}
                                >
                                    B
                                </TooltipToggle>
                            }
                        />
                    </InspectorSection>
                    {isText ? null : (
                        <InspectorSection value="style" title="Shape" icon={Shapes}>
                            <ToggleGroup
                                value={[data.kind]}
                                variant="outline"
                                className="grid w-full grid-cols-6 gap-2"
                                onValueChange={(values) => {
                                    const kind = values[0] as ShapeKind | undefined;
                                    if (kind) updateShape(node.id, { kind });
                                }}
                            >
                                {shapeKinds
                                    .filter((kind) => kind !== "text")
                                    .map((kind) => (
                                        <TooltipToggleGroupItem
                                            key={kind}
                                            value={kind}
                                            aria-label={`${shapeKindDefinitions[kind].label} shape`}
                                            tooltip={shapeKindDefinitions[kind].label}
                                            className="h-10 rounded-lg p-0 data-pressed:border-foreground/20 data-pressed:bg-accent"
                                        >
                                            <ShapeGlyph kind={kind} className="size-5" />
                                        </TooltipToggleGroupItem>
                                    ))}
                            </ToggleGroup>
                        </InspectorSection>
                    )}
                    <InspectorSection value="color" title="Color" icon={Palette}>
                        <Field className="gap-1.5">
                            <FieldLabel className="text-xs text-muted-foreground">
                                Color preset
                            </FieldLabel>
                            <ToggleGroup
                                value={[data.preset]}
                                variant="outline"
                                className="grid w-full grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] justify-items-center gap-1.5"
                                onValueChange={(values) => {
                                    const preset = values[0] as ShapeNodeData["preset"] | undefined;
                                    if (preset) {
                                        updateShape(node.id, {
                                            preset,
                                            backgroundColor: null,
                                            borderColor: null,
                                            textColor: null,
                                        });
                                    }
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
                        {isText ? null : (
                            <ColorControl
                                label="Fill"
                                value={data.backgroundColor}
                                suggestedValue={presetColors.backgroundColor}
                                onChange={(backgroundColor) =>
                                    updateShape(node.id, { backgroundColor })
                                }
                                trailing={
                                    <TooltipToggle
                                        tooltip="Use transparent"
                                        variant="outline"
                                        size="lg"
                                        aria-label="Use transparent"
                                        pressed={data.backgroundTransparent}
                                        onPressedChange={(backgroundTransparent) =>
                                            updateShape(node.id, { backgroundTransparent })
                                        }
                                        className={inspectorIconToggleClassName}
                                    >
                                        <Grid2x2 />
                                    </TooltipToggle>
                                }
                            />
                        )}
                    </InspectorSection>
                    {isText ? null : (
                        <InspectorSection value="border" title="Border" icon={Frame}>
                            <ColorControl
                                label="Color"
                                value={data.borderColor}
                                suggestedValue={presetColors.borderColor}
                                onChange={(borderColor) => updateShape(node.id, { borderColor })}
                            />
                            <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                                <InspectorSelect
                                    label="Style"
                                    ariaLabel="Border style"
                                    value={data.borderStyle}
                                    iconOnly
                                    options={borderStyleOptions}
                                    onValueChange={(borderStyle) =>
                                        updateShape(node.id, {
                                            borderStyle: borderStyle as ComponentBorderStyle,
                                            // A dashed line reads too faint at one pixel
                                            ...(borderStyle === "dashed" && data.borderWidth < 2
                                                ? { borderWidth: 2 as const }
                                                : {}),
                                        })
                                    }
                                />
                                <InspectorSelect
                                    label="Width"
                                    ariaLabel="Border width"
                                    value={String(data.borderWidth)}
                                    options={componentBorderWidths.map((value) => ({
                                        value: String(value),
                                        label: `${value}px`,
                                    }))}
                                    onValueChange={(value) =>
                                        updateShape(node.id, {
                                            borderWidth: Number(value) as ComponentBorderWidth,
                                        })
                                    }
                                />
                                <TooltipToggle
                                    tooltip="Use shadow"
                                    variant="outline"
                                    size="lg"
                                    aria-label="Use shadow"
                                    pressed={data.shadow}
                                    onPressedChange={(shadow) => updateShape(node.id, { shadow })}
                                    className={inspectorIconToggleClassName}
                                >
                                    <IconShadow />
                                </TooltipToggle>
                            </div>
                        </InspectorSection>
                    )}
                </Accordion>
            </div>
        </div>
    );
}
