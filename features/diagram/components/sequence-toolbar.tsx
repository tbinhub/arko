import {
    ArrowLeft,
    ArrowLeftRight,
    ArrowRight,
    Brackets,
    CodeXml,
    ListOrdered,
    LockKeyhole,
    ListPlus,
    PenLine,
    Send,
    Trash2,
    UnlockKeyhole,
    UserPlus,
} from "lucide-react";
import { componentPresetSwatches } from "@/features/diagram/nodes/component/component-node-appearance";
import { componentColorPresets } from "@/features/diagram/nodes/component/component-node.types";
import {
    addFragmentSection,
    addParticipant,
    createParticipant,
    insertSteps,
    moveParticipant,
    nextStep,
    splittableFragments,
    wrapSteps,
    type FragmentKind,
    type MessageKind,
    type ParticipantShape,
    type SequenceNodeData,
    type SequenceParticipant,
    type SequenceStep,
} from "@/features/diagram/nodes/sequence/sequence-model";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import {
    ChoicePopover,
    colorChoices,
    Divider,
    ToolbarButton,
    ToolbarShell,
} from "./floating-toolbar";
import { fragmentOptions, messageOptions, shapeOptions } from "./sequence-choices";

const presetChoices = colorChoices(componentColorPresets, componentPresetSwatches);
const tiles = (options: typeof messageOptions | typeof fragmentOptions | typeof shapeOptions) =>
    options.map(({ value, label, icon }) => ({ value, label, content: icon, caption: label }));
const messageChoices = tiles(messageOptions);
const fragmentChoices = tiles(fragmentOptions);
const shapeChoices = tiles(shapeOptions);

// The buttons follow the part picked inside the block
export function SequenceToolbar({ id, data }: { id: string; data: SequenceNodeData }) {
    const update = useDiagramStore((state) => state.updateSequenceNode);
    const toggleLock = useDiagramStore((state) => state.toggleComponentNodeLock);
    const remove = useDiagramStore((state) => state.deleteNode);
    const selectPart = useDiagramStore((state) => state.selectSequencePart);
    const removePart = useDiagramStore((state) => state.deleteSelectedPart);
    const picked = useDiagramStore((state) =>
        state.selectedSequencePart?.nodeId === id ? state.selectedSequencePart : null,
    );
    const openCode = useDiagramStore((state) => state.openSequenceCode);
    const partId = picked?.id ?? null;
    const participantIndex = data.participants.findIndex((item) => item.id === partId);
    const participant = data.participants[participantIndex];
    const step = data.steps.find((item) => item.id === partId);

    const changeStep = (next: (step: SequenceStep) => SequenceStep) =>
        update(id, (current) => ({
            ...current,
            steps: current.steps.map((item) => (item.id === partId ? next(item) : item)),
        }));
    const changeParticipant = (patch: Partial<SequenceParticipant>) =>
        update(id, (current) => ({
            ...current,
            participants: current.participants.map((item) =>
                item.id === partId ? { ...item, ...patch } : item,
            ),
        }));
    // New rows follow the picked part so the flow can be written one step after the other
    const add = (type: "message" | "note") => {
        const { index, step: added } = nextStep(data, type, picked);
        update(id, (current) => insertSteps(current, index, [added]));
        selectPart({ nodeId: id, kind: "step", id: added.id });
    };
    const addButtons = (
        <>
            <ToolbarButton label="Add message" onClick={() => add("message")}>
                <Send />
            </ToolbarButton>
            <ToolbarButton label="Add note" onClick={() => add("note")}>
                <PenLine />
            </ToolbarButton>
        </>
    );

    const deleteButton = (label: string) => (
        <ToolbarButton label={label} destructive onClick={() => removePart()}>
            <Trash2 />
        </ToolbarButton>
    );
    const wrapButton = (
        <ChoicePopover
            label="Wrap in fragment"
            value=""
            icon={<Brackets />}
            choices={fragmentChoices}
            columns={3}
            onChange={(kind) =>
                update(id, (current) =>
                    wrapSteps(current, partId!, picked?.endId ?? partId!, kind as FragmentKind),
                )
            }
        />
    );

    function partButtons() {
        if (picked?.endId) {
            return (
                <>
                    {wrapButton}
                    {deleteButton("Delete selected rows")}
                </>
            );
        }
        if (participant) {
            return (
                <>
                    {addButtons}
                    <Divider />
                    <ChoicePopover
                        label="Color preset"
                        value={participant.preset}
                        choices={presetChoices}
                        columns={5}
                        onChange={(preset) =>
                            changeParticipant({
                                preset: preset as SequenceParticipant["preset"],
                            })
                        }
                    />
                    <ChoicePopover
                        label="Shape"
                        value={participant.shape}
                        choices={shapeChoices}
                        columns={3}
                        onChange={(shape) =>
                            changeParticipant({ shape: shape as ParticipantShape })
                        }
                    />
                    <ToolbarButton
                        label="Move left"
                        onClick={() =>
                            update(id, (current) =>
                                moveParticipant(current, partId!, participantIndex - 1),
                            )
                        }
                    >
                        <ArrowLeft />
                    </ToolbarButton>
                    <ToolbarButton
                        label="Move right"
                        onClick={() =>
                            update(id, (current) =>
                                moveParticipant(current, partId!, participantIndex + 1),
                            )
                        }
                    >
                        <ArrowRight />
                    </ToolbarButton>
                    {deleteButton("Delete participant")}
                </>
            );
        }
        if (step?.type === "message") {
            return (
                <>
                    {addButtons}
                    <Divider />
                    <ChoicePopover
                        label="Message type"
                        value={step.kind}
                        choices={messageChoices}
                        columns={3}
                        onChange={(kind) =>
                            changeStep((item) =>
                                item.type === "message"
                                    ? { ...item, kind: kind as MessageKind }
                                    : item,
                            )
                        }
                    />
                    <ToolbarButton
                        label="Reverse direction"
                        onClick={() =>
                            changeStep((item) =>
                                item.type === "message"
                                    ? { ...item, from: item.to, to: item.from }
                                    : item,
                            )
                        }
                    >
                        <ArrowLeftRight />
                    </ToolbarButton>
                    {wrapButton}
                    {deleteButton("Delete message")}
                </>
            );
        }
        if (step?.type === "note") {
            return (
                <>
                    {addButtons}
                    <Divider />
                    {wrapButton}
                    {deleteButton("Delete note")}
                </>
            );
        }
        if (step?.type === "open") {
            return (
                <>
                    <ChoicePopover
                        label="Fragment type"
                        value={step.kind}
                        choices={fragmentChoices}
                        columns={3}
                        onChange={(kind) =>
                            changeStep((item) =>
                                item.type === "open"
                                    ? { ...item, kind: kind as FragmentKind }
                                    : item,
                            )
                        }
                    />
                    {splittableFragments.includes(step.kind) ? (
                        <ToolbarButton
                            label="Add section"
                            onClick={() =>
                                update(id, (current) => addFragmentSection(current, partId!))
                            }
                        >
                            <ListPlus />
                        </ToolbarButton>
                    ) : null}
                    {deleteButton("Remove fragment")}
                </>
            );
        }
        if (step?.type === "else") return deleteButton("Remove section");
        return null;
    }

    if (!data.locked && (participant || step)) {
        return <ToolbarShell>{partButtons()}</ToolbarShell>;
    }

    return (
        <ToolbarShell>
            {data.locked ? null : (
                <>
                    <ToolbarButton
                        label="Add new item"
                        onClick={() => {
                            const added = createParticipant();
                            update(id, (current) => addParticipant(current, added));
                            selectPart({ nodeId: id, kind: "participant", id: added.id });
                        }}
                    >
                        <UserPlus />
                    </ToolbarButton>
                    {addButtons}
                    <ToolbarButton
                        label="Number messages"
                        pressed={data.numbered}
                        onClick={() =>
                            update(id, (current) => ({ ...current, numbered: !current.numbered }))
                        }
                    >
                        <ListOrdered />
                    </ToolbarButton>
                    <ChoicePopover
                        label="Color palette"
                        value={data.preset}
                        choices={presetChoices}
                        columns={5}
                        onChange={(preset) =>
                            update(id, (current) => ({
                                ...current,
                                preset: preset as SequenceNodeData["preset"],
                            }))
                        }
                    />
                    <Divider />
                </>
            )}
            <ToolbarButton label="Mermaid code" onClick={() => openCode(id)}>
                <CodeXml />
            </ToolbarButton>
            <ToolbarButton
                label={data.locked ? "Unlock sequence" : "Lock sequence"}
                pressed={data.locked}
                onClick={() => toggleLock(id)}
            >
                {data.locked ? <UnlockKeyhole /> : <LockKeyhole />}
            </ToolbarButton>
            <ToolbarButton label="Delete sequence" destructive onClick={() => remove(id)}>
                <Trash2 />
            </ToolbarButton>
        </ToolbarShell>
    );
}
