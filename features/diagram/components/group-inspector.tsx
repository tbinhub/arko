"use client";

import { useState } from "react";
import { Palette, PanelRightClose, TextCursorInput, Trash2, Ungroup } from "lucide-react";
import { cn } from "cn";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { groupColors, groupColorStyles } from "@/features/diagram/nodes/group/group-node.colors";
import type { GroupNode } from "@/features/diagram/nodes/group/group-node.types";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { InspectorSection, inspectorPanelClassName } from "./editor-inspector-controls";
import { EditorPanelHeader } from "./editor-panel-header";

const openSections = ["name", "color"];

function HeaderButton({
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
    const setGroupColor = useDiagramStore((state) => state.setGroupColor);
    const ungroupSelection = useDiagramStore((state) => state.ungroupSelection);
    const deleteSelection = useDiagramStore((state) => state.deleteSelection);

    return (
        <div className={inspectorPanelClassName}>
            <div className="border-b">
                <EditorPanelHeader
                    title="Group"
                    actions={
                        <>
                            <div className="flex items-center gap-0.5">
                                <HeaderButton label="Ungroup" onClick={ungroupSelection}>
                                    <Ungroup />
                                </HeaderButton>
                                <HeaderButton
                                    label="Delete group"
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
                    <InspectorSection value="name" title="Name" icon={TextCursorInput}>
                        <Field className="gap-1.5">
                            <FieldLabel
                                htmlFor="group-title"
                                className="text-xs text-muted-foreground"
                            >
                                Title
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
                    </InspectorSection>
                    <InspectorSection value="color" title="Color" icon={Palette}>
                        <Field className="gap-1.5">
                            <FieldLabel className="text-xs text-muted-foreground">
                                Group color
                            </FieldLabel>
                            <ToggleGroup
                                value={[node.data.color]}
                                variant="outline"
                                className="flex w-full flex-wrap gap-2"
                                onValueChange={(values) => {
                                    const color = values[0] as GroupNode["data"]["color"] | undefined;
                                    if (color) setGroupColor(node.id, color);
                                }}
                            >
                                {groupColors.map((color) => (
                                    <ToggleGroupItem
                                        key={color}
                                        value={color}
                                        aria-label={`${color} group color`}
                                        className="size-9 rounded-lg p-0 data-pressed:border-foreground/20 data-pressed:bg-background data-pressed:shadow-xs"
                                    >
                                        <span
                                            className={cn(
                                                "size-3.5 rounded-full ring-1 ring-black/8",
                                                groupColorStyles[color].swatch,
                                            )}
                                        />
                                    </ToggleGroupItem>
                                ))}
                            </ToggleGroup>
                        </Field>
                    </InspectorSection>
                </Accordion>
            </ScrollArea>
        </div>
    );
}
