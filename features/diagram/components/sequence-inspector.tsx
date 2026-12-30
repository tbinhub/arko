"use client";

import { createElement, useState, type ReactNode } from "react";
import {
    Ban,
    Box,
    CodeXml,
    ListOrdered,
    LockKeyhole,
    MousePointerClick,
    PanelRightClose,
    Trash2,
    TypeOutline,
    UnlockKeyhole,
    Users,
} from "lucide-react";
import { cn } from "cn";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { componentPresetSwatches } from "@/features/diagram/nodes/component/component-node-appearance";
import { componentColorPresets } from "@/features/diagram/nodes/component/component-node.types";
import { getComponentIcon } from "@/features/diagram/nodes/component/component-node-icons";
import { ComponentIconPicker } from "@/features/diagram/nodes/component/component-icon-picker";
import { InlineRowInput } from "@/features/diagram/nodes/shared/inline-row-input";
import {
    addParticipant,
    createParticipant,
    SEQUENCE_LABEL_MAX_LENGTH,
    SEQUENCE_MAX_PARTICIPANTS,
    SEQUENCE_NOTE_MAX_LENGTH,
    SEQUENCE_PARTICIPANT_MAX_LENGTH,
    SEQUENCE_TITLE_MAX_LENGTH,
    setPartText,
    stepRange,
    wrapSteps,
    type FragmentKind,
    type MessageKind,
    type ParticipantShape,
    type SequenceParticipant,
    type SequenceStep,
} from "@/features/diagram/nodes/sequence/sequence-model";
import type { SequenceNode } from "@/features/diagram/nodes/sequence/sequence-node.factory";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import {
    InspectorSection,
    InspectorSelect,
    inspectorPanelClassName,
    inspectorPressedClassName,
    inspectorSwitchClassName,
} from "./editor-inspector-controls";
import { EditorPanelHeader } from "./editor-panel-header";
import { HeaderButton } from "./group-inspector";
import { fragmentOptions, messageOptions, shapeOptions } from "./sequence-choices";
import { SequenceCodeEditor } from "./sequence-code-editor";
import { TooltipToggleGroupItem, capitalize } from "./tooltip-toggle";

const openSections = ["content", "participants", "selection", "code"];
const fieldsetClassName = "grid min-w-0 gap-4";

// Keeps its own text until it is left and starts again when the saved value changes
function TextField({
    id,
    label,
    value,
    maxLength,
    area,
    onCommit,
}: {
    id: string;
    label: string;
    value: string;
    maxLength: number;
    area?: boolean;
    onCommit: (value: string) => void;
}) {
    const Control = area ? Textarea : Input;
    return (
        <Field className="gap-1.5">
            <FieldLabel htmlFor={id} className="text-xs text-muted-foreground">
                {label}
            </FieldLabel>
            <Control
                key={`${id}:${value}`}
                id={id}
                defaultValue={value}
                maxLength={maxLength}
                className="bg-background"
                onBlur={(event) => onCommit(event.currentTarget.value)}
            />
        </Field>
    );
}

// Picture tiles in the same look as the arrangement choice of components
function TileField({
    label,
    value,
    options,
    columns,
    iconOnly,
    onChange,
}: {
    label: string;
    value: string;
    options: readonly { value: string; label: string; icon: ReactNode }[];
    columns: number;
    iconOnly?: boolean;
    onChange: (value: string) => void;
}) {
    return (
        <Field className="gap-1.5">
            <FieldLabel className="text-xs text-muted-foreground">{label}</FieldLabel>
            <ToggleGroup
                value={[value]}
                variant="outline"
                className="grid w-full gap-2"
                style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
                onValueChange={(values) => {
                    if (values[0]) onChange(values[0] as string);
                }}
            >
                {options.map((option) => (
                    <TooltipToggleGroupItem
                        key={option.value}
                        value={option.value}
                        aria-label={option.label}
                        tooltip={option.label}
                        className={cn(
                            "flex-col gap-1 rounded-lg p-0 text-muted-foreground data-pressed:text-foreground",
                            iconOnly ? "h-10" : "h-14",
                            inspectorPressedClassName,
                        )}
                    >
                        {option.icon}
                        {iconOnly ? null : (
                            <span className="text-[11px] leading-none font-medium">
                                {option.label}
                            </span>
                        )}
                    </TooltipToggleGroupItem>
                ))}
            </ToggleGroup>
        </Field>
    );
}

function PresetField({
    label,
    value,
    onChange,
}: {
    label: string;
    value: SequenceParticipant["preset"];
    onChange: (value: SequenceParticipant["preset"]) => void;
}) {
    return (
        <Field className="gap-1.5">
            <FieldLabel className="text-xs text-muted-foreground">{label}</FieldLabel>
            <ToggleGroup
                value={[value]}
                variant="outline"
                // At least seven fit across the narrowest panel
                className="grid w-full grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] justify-items-center gap-1.5"
                onValueChange={(values) => {
                    const preset = values[0] as SequenceParticipant["preset"] | undefined;
                    if (preset) onChange(preset);
                }}
            >
                {componentColorPresets.map((preset) => (
                    <TooltipToggleGroupItem
                        key={preset}
                        value={preset}
                        aria-label={`${preset} ${label.toLowerCase()}`}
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
    );
}

export function SequenceInspector({ node, onHide }: { node: SequenceNode; onHide: () => void }) {
    const [expanded, setExpanded] = useState<string[]>(openSections);
    const [renamingId, setRenamingId] = useState<string | null>(null);
    const update = useDiagramStore((state) => state.updateSequenceNode);
    const toggleLock = useDiagramStore((state) => state.toggleComponentNodeLock);
    const remove = useDiagramStore((state) => state.deleteNode);
    const selectPart = useDiagramStore((state) => state.selectSequencePart);
    const picked = useDiagramStore((state) =>
        state.selectedSequencePart?.nodeId === node.id ? state.selectedSequencePart : null,
    );
    const codeRequested = useDiagramStore((state) => state.sequenceCodeNodeId === node.id);
    // The toolbar button opens a closed code section
    if (codeRequested && !expanded.includes("code")) setExpanded([...expanded, "code"]);
    const partId = picked?.id ?? null;
    const { data } = node;
    const participant = data.participants.find((item) => item.id === partId);
    const step = data.steps.find((item) => item.id === partId);
    const people = data.participants.map((item) => ({ value: item.id, label: item.label }));

    const setText = (id: string) => (value: string) =>
        update(node.id, (current) => setPartText(current, id, value));
    const changeStep = (next: (step: SequenceStep) => SequenceStep) =>
        update(node.id, (current) => ({
            ...current,
            steps: current.steps.map((item) => (item.id === partId ? next(item) : item)),
        }));
    const changeParticipant = (patch: Partial<SequenceParticipant>) =>
        update(node.id, (current) => ({
            ...current,
            participants: current.participants.map((item) =>
                item.id === partId ? { ...item, ...patch } : item,
            ),
        }));

    function selection() {
        if (picked?.endId) {
            const range = stepRange(data.steps, picked.id, picked.endId);
            const rows = range ? data.steps.slice(range.start, range.end + 1) : [];
            const count = rows.filter((item) => item.type === "message").length;
            return (
                <>
                    <p className="text-xs text-muted-foreground">{count} messages selected</p>
                    <TileField
                        label="Wrap in fragment"
                        value=""
                        options={fragmentOptions}
                        columns={3}
                        onChange={(kind) =>
                            update(node.id, (current) =>
                                wrapSteps(current, picked.id, picked.endId!, kind as FragmentKind),
                            )
                        }
                    />
                </>
            );
        }
        if (participant) {
            return (
                <>
                    <TextField
                        id={participant.id}
                        label="Label Text"
                        value={participant.label}
                        maxLength={SEQUENCE_PARTICIPANT_MAX_LENGTH}
                        onCommit={setText(participant.id)}
                    />
                    <TileField
                        label="Shape"
                        value={participant.shape}
                        options={shapeOptions}
                        columns={4}
                        iconOnly
                        onChange={(shape) =>
                            changeParticipant({ shape: shape as ParticipantShape })
                        }
                    />
                    <TileField
                        label="Icon"
                        value={participant.icon ? "icon" : "none"}
                        columns={2}
                        options={[
                            { value: "none", label: "No icon", icon: <Ban className="size-4" /> },
                            {
                                value: "icon",
                                label: "Icon",
                                icon: participant.icon ? (
                                    createElement(getComponentIcon(participant.icon), {
                                        className: "size-4",
                                    })
                                ) : (
                                    <Box className="size-4" />
                                ),
                            },
                        ]}
                        onChange={(choice) =>
                            changeParticipant({ icon: choice === "none" ? null : "box" })
                        }
                    />
                    {participant.icon ? (
                        <ComponentIconPicker
                            value={participant.icon}
                            onValueChange={(icon) => changeParticipant({ icon })}
                        />
                    ) : null}
                    <PresetField
                        label="Color preset"
                        value={participant.preset}
                        onChange={(preset) => changeParticipant({ preset })}
                    />
                </>
            );
        }
        if (step?.type === "message") {
            return (
                <>
                    <TextField
                        id={step.id}
                        label="Label Text"
                        value={step.label}
                        maxLength={SEQUENCE_LABEL_MAX_LENGTH}
                        onCommit={setText(step.id)}
                    />
                    {(["from", "to"] as const).map((end) => (
                        <InspectorSelect
                            key={end}
                            label={end === "from" ? "Start" : "End"}
                            value={step[end]}
                            options={people}
                            onValueChange={(value) =>
                                changeStep((item) =>
                                    item.type === "message" ? { ...item, [end]: value } : item,
                                )
                            }
                        />
                    ))}
                    <TileField
                        label="Type"
                        value={step.kind}
                        options={messageOptions}
                        columns={3}
                        onChange={(kind) =>
                            changeStep((item) =>
                                item.type === "message"
                                    ? { ...item, kind: kind as MessageKind }
                                    : item,
                            )
                        }
                    />
                </>
            );
        }
        if (step?.type === "note") {
            const [first, last = first] = step.over;
            const span = (from: string, to: string) =>
                changeStep((item) =>
                    item.type === "note"
                        ? { ...item, over: from === to ? [from] : [from, to] }
                        : item,
                );
            return (
                <>
                    <TextField
                        id={step.id}
                        label="Label Text"
                        area
                        value={step.text}
                        maxLength={SEQUENCE_NOTE_MAX_LENGTH}
                        onCommit={setText(step.id)}
                    />
                    <InspectorSelect
                        label="Start"
                        value={first}
                        options={people}
                        onValueChange={(value) => span(value, last)}
                    />
                    <InspectorSelect
                        label="End"
                        value={last}
                        options={people}
                        onValueChange={(value) => span(first, value)}
                    />
                </>
            );
        }
        if (step?.type === "open" || step?.type === "else") {
            return (
                <>
                    {step.type === "open" ? (
                        <TileField
                            label="Type"
                            value={step.kind}
                            options={fragmentOptions}
                            columns={3}
                            onChange={(kind) =>
                                changeStep((item) =>
                                    item.type === "open"
                                        ? { ...item, kind: kind as FragmentKind }
                                        : item,
                                )
                            }
                        />
                    ) : null}
                    <TextField
                        id={step.id}
                        label="Condition"
                        value={step.label}
                        maxLength={SEQUENCE_LABEL_MAX_LENGTH}
                        onCommit={setText(step.id)}
                    />
                </>
            );
        }
        return null;
    }

    return (
        <div className={inspectorPanelClassName}>
            <div className="border-b">
                <EditorPanelHeader
                    title="Configuration"
                    actions={
                        <>
                            <div className="flex items-center gap-0.5">
                                <HeaderButton
                                    label={data.locked ? "Unlock Sequence" : "Lock Sequence"}
                                    onClick={() => toggleLock(node.id)}
                                >
                                    {data.locked ? <UnlockKeyhole /> : <LockKeyhole />}
                                </HeaderButton>
                                <HeaderButton
                                    label="Delete Sequence"
                                    destructive
                                    onClick={() => remove(node.id)}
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
            <div data-inspector-scroll className="min-h-0 flex-1 overflow-y-auto">
                <Accordion value={expanded} onValueChange={setExpanded} multiple>
                    <InspectorSection value="content" title="Content" icon={TypeOutline}>
                        <fieldset disabled={data.locked} className={fieldsetClassName}>
                            <TextField
                                id="title"
                                label="Label Text"
                                value={data.title}
                                maxLength={SEQUENCE_TITLE_MAX_LENGTH}
                                onCommit={setText("title")}
                            />
                            <label className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-2">
                                    <ListOrdered className="size-3.5" />
                                    Number messages
                                </span>
                                <Switch
                                    checked={data.numbered}
                                    disabled={data.locked}
                                    className={inspectorSwitchClassName}
                                    onCheckedChange={(numbered) =>
                                        update(node.id, (current) => ({ ...current, numbered }))
                                    }
                                />
                            </label>
                            <PresetField
                                label="Color palette"
                                value={data.preset}
                                onChange={(preset) =>
                                    update(node.id, (current) => ({ ...current, preset }))
                                }
                            />
                        </fieldset>
                    </InspectorSection>
                    <InspectorSection value="participants" title="Participants" icon={Users}>
                        <div className="grid gap-1">
                            {data.participants.map((item) =>
                                item.id === renamingId && !data.locked ? (
                                    <InlineRowInput
                                        key={item.id}
                                        label="Item name"
                                        defaultValue={item.label}
                                        maxLength={SEQUENCE_PARTICIPANT_MAX_LENGTH}
                                        className="font-sans"
                                        onEnd={(end, value) => {
                                            setRenamingId(null);
                                            if (end !== "escape") setText(item.id)(value);
                                        }}
                                    />
                                ) : (
                                    <Button
                                        key={item.id}
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        aria-pressed={item.id === partId}
                                        className={cn(
                                            "justify-start",
                                            item.id === partId && "bg-accent",
                                        )}
                                        onClick={() =>
                                            selectPart({
                                                nodeId: node.id,
                                                kind: "participant",
                                                id: item.id,
                                            })
                                        }
                                        onDoubleClick={() => setRenamingId(item.id)}
                                    >
                                        <span
                                            className={cn(
                                                "size-2.5 rounded-full ring-1 ring-black/10",
                                                componentPresetSwatches[item.preset],
                                            )}
                                        />
                                        <span className="truncate">{item.label}</span>
                                    </Button>
                                ),
                            )}
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={
                                data.locked || data.participants.length >= SEQUENCE_MAX_PARTICIPANTS
                            }
                            onClick={() => {
                                const added = createParticipant();
                                update(node.id, (current) => addParticipant(current, added));
                                selectPart({ nodeId: node.id, kind: "participant", id: added.id });
                            }}
                        >
                            Add new item
                        </Button>
                    </InspectorSection>
                    {participant || step ? (
                        <InspectorSection
                            value="selection"
                            title="Selection"
                            icon={MousePointerClick}
                        >
                            <fieldset disabled={data.locked} className={fieldsetClassName}>
                                {selection()}
                            </fieldset>
                        </InspectorSection>
                    ) : null}
                    {/* The code belongs to the whole sequence and not to a part of it */}
                    {picked ? null : (
                        <InspectorSection value="code" title="Mermaid code" icon={CodeXml}>
                            <SequenceCodeEditor key={node.id} node={node} />
                        </InspectorSection>
                    )}
                </Accordion>
            </div>
        </div>
    );
}
