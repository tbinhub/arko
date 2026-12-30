"use client";

import { createElement, useState } from "react";
import {
    Ban,
    Box,
    Palette,
    PanelRightClose,
    Scan,
    TextCursorInput,
    Trash2,
    Ungroup,
} from "lucide-react";
import { cn } from "cn";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { COMPONENT_DESCRIPTION_MAX_LENGTH } from "@/features/diagram/nodes/component/component-node.constants";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { groupColors, groupColorStyles } from "@/features/diagram/nodes/group/group-node.colors";
import type { GroupNode } from "@/features/diagram/nodes/group/group-node.types";
import { ComponentIconPicker } from "@/features/diagram/nodes/component/component-icon-picker";
import { getComponentIcon } from "@/features/diagram/nodes/component/component-node-icons";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import {
    InspectorSection,
    inspectorPanelClassName,
    inspectorPressedClassName,
    inspectorSwitchClassName,
} from "./editor-inspector-controls";
import { EditorPanelHeader } from "./editor-panel-header";
import { TooltipToggleGroupItem, capitalize } from "./tooltip-toggle";

const openSections = ["content", "color"];

export function HeaderButton({
    label,
    onClick,
    destructive = false,
    children,
}: {
    label: string;
    onClick: () => void;
    destructive?: boolean;
    children: React.ReactNode;
}) {
    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={label}
                        className={cn(
                            "text-muted-foreground",
                            destructive
                                ? "hover:bg-destructive/10 hover:text-destructive"
                                : "hover:text-foreground",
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

export function GroupInspector({ node, onHide }: { node: GroupNode; onHide: () => void }) {
    const [expandedSections, setExpandedSections] = useState<string[]>(openSections);
    const renameGroup = useDiagramStore((state) => state.renameGroup);
    const setGroupDescription = useDiagramStore((state) => state.setGroupDescription);
    const setGroupTransparent = useDiagramStore((state) => state.setGroupTransparent);
    const fitGroup = useDiagramStore((state) => state.fitGroup);
    const setGroupColor = useDiagramStore((state) => state.setGroupColor);
    const setGroupIcon = useDiagramStore((state) => state.setGroupIcon);
    const ungroupSelection = useDiagramStore((state) => state.ungroupSelection);
    const deleteSelection = useDiagramStore((state) => state.deleteSelection);

    return (
        <div className={inspectorPanelClassName}>
            <div className="border-b">
                <EditorPanelHeader
                    title="Configuration"
                    actions={
                        <>
                            <div className="flex items-center gap-0.5">
                                {node.data.frame ? null : (
                                    <HeaderButton label="Ungroup" onClick={ungroupSelection}>
                                        <Ungroup />
                                    </HeaderButton>
                                )}
                                <HeaderButton
                                    label={node.data.frame ? "Delete frame" : "Delete group"}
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
            <ScrollArea className="min-h-0 flex-1">
                <Accordion value={expandedSections} onValueChange={setExpandedSections} multiple>
                    <InspectorSection value="content" title="Content" icon={TextCursorInput}>
                        <Field className="gap-1.5">
                            <FieldLabel
                                htmlFor="group-title"
                                className="text-xs text-muted-foreground"
                            >
                                Label Text
                            </FieldLabel>
                            <Input
                                key={node.data.title}
                                id="group-title"
                                defaultValue={node.data.title}
                                maxLength={80}
                                onBlur={(event) => {
                                    if (!event.currentTarget.value.trim()) {
                                        event.currentTarget.value = node.data.title;
                                    } else {
                                        renameGroup(node.id, event.currentTarget.value);
                                    }
                                }}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") event.currentTarget.blur();
                                    if (event.key === "Escape") {
                                        event.currentTarget.value = node.data.title;
                                        event.currentTarget.blur();
                                    }
                                }}
                            />
                        </Field>
                        <Field className="gap-1.5">
                            <FieldLabel className="text-xs text-muted-foreground">Icon</FieldLabel>
                            <ToggleGroup
                                value={[node.data.icon ? "icon" : "none"]}
                                variant="outline"
                                className="grid w-full grid-cols-2 gap-2"
                                onValueChange={(values) => {
                                    if (values[0] === "none") setGroupIcon(node.id, null);
                                    if (values[0] === "icon") setGroupIcon(node.id, "box");
                                }}
                            >
                                {["none", "icon"].map((choice) => (
                                    <TooltipToggleGroupItem
                                        key={choice}
                                        value={choice}
                                        aria-label={choice === "none" ? "No icon" : "Icon"}
                                        tooltip={choice === "none" ? "No icon" : "Icon"}
                                        className={cn(
                                            "h-14 flex-col gap-1 rounded-lg p-0 text-muted-foreground data-pressed:text-foreground",
                                            inspectorPressedClassName,
                                        )}
                                    >
                                        {choice === "none" ? (
                                            <Ban className="size-4" />
                                        ) : node.data.icon ? (
                                            createElement(getComponentIcon(node.data.icon), {
                                                className: "size-4",
                                            })
                                        ) : (
                                            <Box className="size-4" />
                                        )}
                                        <span className="text-[11px] leading-none font-medium">
                                            {choice === "none" ? "No icon" : "Icon"}
                                        </span>
                                    </TooltipToggleGroupItem>
                                ))}
                            </ToggleGroup>
                            {node.data.icon ? (
                                <ComponentIconPicker
                                    value={node.data.icon}
                                    onValueChange={(icon) => setGroupIcon(node.id, icon)}
                                />
                            ) : null}
                        </Field>
                        <Field className="gap-1.5">
                            <FieldLabel
                                htmlFor="group-description"
                                className="text-xs text-muted-foreground"
                            >
                                Metadata
                            </FieldLabel>
                            <Textarea
                                key={node.data.description}
                                id="group-description"
                                defaultValue={node.data.description}
                                maxLength={COMPONENT_DESCRIPTION_MAX_LENGTH}
                                rows={3}
                                placeholder="Give more context for this group..."
                                className="resize-none bg-background"
                                onBlur={(event) =>
                                    setGroupDescription(node.id, event.currentTarget.value)
                                }
                            />
                            <p className="text-[11px] text-muted-foreground">
                                Stored with the group, hidden on canvas.
                            </p>
                        </Field>
                        {node.data.frame ? null : (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full bg-background"
                                onClick={() => fitGroup(node.id)}
                            >
                                <Scan />
                                Make it fit
                            </Button>
                        )}
                    </InspectorSection>
                    <InspectorSection value="color" title="Color" icon={Palette}>
                        <Field className="gap-1.5">
                            <FieldLabel className="text-xs text-muted-foreground">
                                Group color
                            </FieldLabel>
                            <ToggleGroup
                                value={[node.data.color]}
                                variant="outline"
                                className="grid w-full grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] justify-items-center gap-1.5"
                                onValueChange={(values) => {
                                    const color = values[0] as
                                        GroupNode["data"]["color"] | undefined;
                                    if (color) setGroupColor(node.id, color);
                                }}
                            >
                                {groupColors.map((color) => (
                                    <TooltipToggleGroupItem
                                        key={color}
                                        value={color}
                                        aria-label={`${color} group color`}
                                        tooltip={capitalize(color)}
                                        className="size-9 rounded-lg p-0 data-pressed:border-foreground/20 data-pressed:bg-accent"
                                    >
                                        <span
                                            className={cn(
                                                "size-3.5 rounded-full ring-1 ring-black/8",
                                                groupColorStyles[color].swatch,
                                            )}
                                        />
                                    </TooltipToggleGroupItem>
                                ))}
                            </ToggleGroup>
                        </Field>
                        <Field
                            orientation="horizontal"
                            className="rounded-lg border border-border bg-background px-3 py-2.5 shadow-xs"
                        >
                            <FieldLabel
                                htmlFor="group-background-transparent"
                                className="text-xs text-foreground"
                            >
                                Use transparent
                            </FieldLabel>
                            <Switch
                                id="group-background-transparent"
                                className={inspectorSwitchClassName}
                                checked={node.data.transparent}
                                onCheckedChange={(transparent) =>
                                    setGroupTransparent(node.id, transparent)
                                }
                            />
                        </Field>
                    </InspectorSection>
                </Accordion>
            </ScrollArea>
        </div>
    );
}
