import { nanoid } from "nanoid";
import { z } from "zod";
import {
    isComponentIconName,
    type ComponentIconName,
} from "@/features/diagram/nodes/component/component-icon-names";
import {
    componentColorPresets,
    type ComponentColorPreset,
} from "@/features/diagram/nodes/component/component-node.types";

export const SEQUENCE_NODE_TYPE = "sequence" as const;
export const SEQUENCE_MAX_PARTICIPANTS = 20;
export const SEQUENCE_MAX_STEPS = 300;
export const SEQUENCE_TITLE_MAX_LENGTH = 80;
export const SEQUENCE_PARTICIPANT_MAX_LENGTH = 40;
export const SEQUENCE_LABEL_MAX_LENGTH = 120;
export const SEQUENCE_NOTE_MAX_LENGTH = 240;

export const SEQUENCE_PARTICIPANT_DEFAULT_LABEL = "Sequence Item";
// The participant kinds sequence diagrams commonly use
export const participantShapes = ["rectangle", "actor", "database", "queue"] as const;
export const messageKinds = ["sync", "async", "reply"] as const;
export const fragmentKinds = ["alt", "opt", "loop", "par", "break", "critical"] as const;
// Only these fragments can be split into more than one section
export const splittableFragments: readonly FragmentKind[] = ["alt", "par", "critical"];

export type ParticipantShape = (typeof participantShapes)[number];
export type MessageKind = (typeof messageKinds)[number];
export type FragmentKind = (typeof fragmentKinds)[number];

const id = z.string().min(1).max(64);

const participantSchema = z.object({
    id,
    label: z
        .string()
        .trim()
        .min(1)
        .max(SEQUENCE_PARTICIPANT_MAX_LENGTH)
        .catch(SEQUENCE_PARTICIPANT_DEFAULT_LABEL),
    shape: z.enum(participantShapes).catch("rectangle"),
    icon: z
        .custom<ComponentIconName>(
            (value) => typeof value === "string" && isComponentIconName(value),
        )
        .nullable()
        .catch(null),
    preset: z.enum(componentColorPresets).catch("default"),
});

const label = z.string().trim().max(SEQUENCE_LABEL_MAX_LENGTH).catch("");

const stepSchema = z.discriminatedUnion("type", [
    z.object({
        id,
        type: z.literal("message"),
        from: id,
        to: id,
        label,
        kind: z.enum(messageKinds).catch("sync"),
    }),
    z.object({
        id,
        type: z.literal("note"),
        // One participant or the first and the last one the note spans
        over: z.array(id).min(1).max(2),
        text: z.string().trim().max(SEQUENCE_NOTE_MAX_LENGTH).catch(""),
    }),
    // A fragment is a pair of open and close rows with optional else rows between them
    z.object({ id, type: z.literal("open"), kind: z.enum(fragmentKinds).catch("opt"), label }),
    z.object({ id, type: z.literal("else"), label }),
    z.object({ id, type: z.literal("close") }),
]);

export type SequenceParticipant = z.infer<typeof participantSchema>;
export type SequenceStep = z.infer<typeof stepSchema>;
export type SequenceMessage = Extract<SequenceStep, { type: "message" }>;

export type SequenceNodeData = {
    title: string;
    locked: boolean;
    numbered: boolean;
    animated: boolean;
    // Colors the whole block and every participant that has no color of its own
    preset: ComponentColorPreset;
    participants: SequenceParticipant[];
    steps: SequenceStep[];
};

export function createPartId() {
    return nanoid(10);
}

export function createParticipant(
    patch: Partial<Omit<SequenceParticipant, "id">> & { id?: string } = {},
): SequenceParticipant {
    return {
        id: patch.id ?? createPartId(),
        label: patch.label ?? SEQUENCE_PARTICIPANT_DEFAULT_LABEL,
        shape: patch.shape ?? "rectangle",
        icon: patch.icon ?? null,
        preset: patch.preset ?? "default",
    };
}

function readList<T>(value: unknown, schema: z.ZodType<T>, max: number): T[] {
    if (!Array.isArray(value)) return [];
    return value.slice(0, max).flatMap((item) => {
        const parsed = schema.safeParse(item);
        return parsed.success ? [parsed.data] : [];
    });
}

// Makes every open row have one close row and drops rows that belong to no fragment
export function balanceSteps(steps: readonly SequenceStep[]): SequenceStep[] {
    const result: SequenceStep[] = [];
    const open: FragmentKind[] = [];
    for (const step of steps) {
        if (step.type === "open") open.push(step.kind);
        if (step.type === "close" && open.pop() === undefined) continue;
        if (step.type === "else" && !splittableFragments.includes(open.at(-1) ?? "opt")) continue;
        result.push(step);
    }
    while (open.pop() !== undefined) result.push({ id: createPartId(), type: "close" });
    return result;
}

// Reads any saved or pasted value into data that is always safe to draw
export function normalizeSequenceData(value: unknown): SequenceNodeData {
    const raw = (typeof value === "object" && value !== null ? value : {}) as Record<
        string,
        unknown
    >;
    const seen = new Set<string>();
    const unique = <T extends { id: string }>(item: T): T => {
        const next = seen.has(item.id) ? { ...item, id: createPartId() } : item;
        seen.add(next.id);
        return next;
    };
    const participants: SequenceParticipant[] = [];
    for (const item of readList(raw.participants, participantSchema, SEQUENCE_MAX_PARTICIPANTS)) {
        // A second participant with the same id could not be told apart by its messages
        if (!participants.some((other) => other.id === item.id)) participants.push(unique(item));
    }
    if (!participants.length) participants.push(unique(createParticipant()));
    const known = new Set(participants.map((item) => item.id));
    const steps = readList(raw.steps, stepSchema, SEQUENCE_MAX_STEPS).filter((step) => {
        if (step.type === "message") return known.has(step.from) && known.has(step.to);
        if (step.type === "note") return step.over.every((item) => known.has(item));
        return true;
    });
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    return {
        title: title.slice(0, SEQUENCE_TITLE_MAX_LENGTH) || "Sequence",
        locked: raw.locked === true,
        numbered: raw.numbered === true,
        animated: raw.animated === true,
        preset: componentColorPresets.find((item) => item === raw.preset) ?? "default",
        participants,
        steps: balanceSteps(steps.map(unique)),
    };
}

// The rows of a fragment from its open row to its close row given any of its own rows
export function fragmentRange(steps: readonly SequenceStep[], index: number) {
    let start = index;
    if (steps[index]?.type !== "open") {
        let depth = 0;
        for (start = index - 1; start >= 0; start -= 1) {
            if (steps[start].type === "close") depth += 1;
            if (steps[start].type === "open") {
                if (depth === 0) break;
                depth -= 1;
            }
        }
    }
    if (start < 0) return null;
    let depth = 0;
    for (let end = start; end < steps.length; end += 1) {
        if (steps[end].type === "open") depth += 1;
        if (steps[end].type === "close") {
            depth -= 1;
            if (depth === 0) return { start, end };
        }
    }
    return null;
}

export function insertSteps(
    data: SequenceNodeData,
    index: number,
    added: readonly SequenceStep[],
): SequenceNodeData {
    if (data.steps.length + added.length > SEQUENCE_MAX_STEPS) return data;
    const steps = data.steps.slice();
    steps.splice(Math.max(0, Math.min(index, steps.length)), 0, ...added);
    return { ...data, steps };
}

// Moves a message or a note or a whole fragment to the gap before the row at that index
export function moveStep(data: SequenceNodeData, stepId: string, gap: number): SequenceNodeData {
    const index = data.steps.findIndex((step) => step.id === stepId);
    const step = data.steps[index];
    if (!step || step.type === "else" || step.type === "close") return data;
    const range =
        step.type === "open" ? fragmentRange(data.steps, index) : { start: index, end: index };
    if (!range || (gap >= range.start && gap <= range.end + 1)) return data;
    const steps = data.steps.slice();
    const moved = steps.splice(range.start, range.end - range.start + 1);
    steps.splice(gap > range.end ? gap - moved.length : gap, 0, ...moved);
    return { ...data, steps };
}

// Removing the open row of a fragment keeps what is inside it
export function removeStep(data: SequenceNodeData, stepId: string): SequenceNodeData {
    const index = data.steps.findIndex((step) => step.id === stepId);
    const step = data.steps[index];
    if (!step || step.type === "close") return data;
    if (step.type !== "open") {
        return { ...data, steps: data.steps.filter((item) => item.id !== stepId) };
    }
    const range = fragmentRange(data.steps, index);
    if (!range) return data;
    let depth = 0;
    const steps = data.steps.filter((item, at) => {
        if (at === range.start || at === range.end) return false;
        if (at < range.start || at > range.end) return true;
        if (item.type === "open") depth += 1;
        if (item.type === "close") depth -= 1;
        return !(item.type === "else" && depth === 0);
    });
    return { ...data, steps };
}

// The rows from one row to another grown until no fragment is cut in half
export function stepRange(steps: readonly SequenceStep[], firstId: string, lastId: string) {
    const a = steps.findIndex((step) => step.id === firstId);
    const b = steps.findIndex((step) => step.id === lastId);
    if (a < 0 || b < 0) return null;
    let start = Math.min(a, b);
    let end = Math.max(a, b);
    for (let changed = true; changed;) {
        changed = false;
        for (let index = start; index <= end; index += 1) {
            const { type } = steps[index];
            if (type === "message" || type === "note") continue;
            const range = fragmentRange(steps, index);
            if (!range || (range.start >= start && range.end <= end)) continue;
            start = Math.min(start, range.start);
            end = Math.max(end, range.end);
            changed = true;
        }
    }
    return { start, end };
}

export function removeSteps(data: SequenceNodeData, firstId: string, lastId: string) {
    const range = stepRange(data.steps, firstId, lastId);
    if (!range) return data;
    const steps = data.steps.filter((_, index) => index < range.start || index > range.end);
    return { ...data, steps };
}

// The message or note to add next after the picked part or at the end when nothing is picked
export function nextStep(
    data: SequenceNodeData,
    type: "message" | "note",
    picked: { id: string; endId?: string } | null,
): { index: number; step: SequenceStep } {
    const { participants, steps } = data;
    const column = (id: string) => participants.findIndex((item) => item.id === id);
    const person = participants.find((item) => item.id === picked?.id);
    const range = picked && !person ? stepRange(steps, picked.id, picked.endId ?? picked.id) : null;
    const index = range ? range.end + 1 : steps.length;
    const last = steps.slice(0, index).findLast((step) => step.type === "message");
    if (type === "note") {
        const over = person
            ? [person.id]
            : last
              ? [...new Set([last.from, last.to])].sort((a, b) => column(a) - column(b))
              : [participants[0].id];
        return { index, step: { id: createPartId(), type: "note", over, text: "Note" } };
    }
    const from = person?.id ?? last?.to ?? participants[0].id;
    const after = participants[column(from) + 1];
    const before = participants[column(from) - 1];
    // The receiver carries on to its neighbour and answers when there is none further on
    const to =
        !person && last && (!after || after.id === last.from) && last.from !== from
            ? last.from
            : ((after ?? before)?.id ?? from);
    return { index, step: createMessage(from, to, messageKindAt(data, index, from, to)) };
}

// Puts a fragment around every row between two rows and grows to take in whole fragments
export function wrapSteps(
    data: SequenceNodeData,
    firstId: string,
    lastId: string,
    kind: FragmentKind,
): SequenceNodeData {
    const range = stepRange(data.steps, firstId, lastId);
    if (!range || data.steps.length + 2 > SEQUENCE_MAX_STEPS) return data;
    const { start, end } = range;
    const steps = data.steps.slice();
    steps.splice(end + 1, 0, { id: createPartId(), type: "close" });
    steps.splice(start, 0, { id: createPartId(), type: "open", kind, label: "" });
    return { ...data, steps };
}

// Adds an empty section at the end of a fragment that can be split
export function addFragmentSection(data: SequenceNodeData, openId: string): SequenceNodeData {
    const index = data.steps.findIndex((step) => step.id === openId);
    const step = data.steps[index];
    if (step?.type !== "open" || !splittableFragments.includes(step.kind)) return data;
    const range = fragmentRange(data.steps, index);
    if (!range) return data;
    return insertSteps(data, range.end, [{ id: createPartId(), type: "else", label: "" }]);
}

export function moveParticipant(data: SequenceNodeData, participantId: string, to: number) {
    const from = data.participants.findIndex((item) => item.id === participantId);
    if (from < 0 || to < 0 || to >= data.participants.length || from === to) return data;
    const participants = data.participants.slice();
    participants.splice(to, 0, ...participants.splice(from, 1));
    return { ...data, participants };
}

// A participant takes its messages along and the last one always stays
export function removeParticipant(data: SequenceNodeData, participantId: string) {
    if (data.participants.length < 2) return data;
    return {
        ...data,
        participants: data.participants.filter((item) => item.id !== participantId),
        steps: data.steps.filter((step) =>
            step.type === "message"
                ? step.from !== participantId && step.to !== participantId
                : step.type !== "note" || !step.over.includes(participantId),
        ),
    };
}

export function createStarterSequence(): SequenceNodeData {
    const user = createParticipant({ label: "User", shape: "actor" });
    const app = createParticipant({ label: "Web App", icon: "globe" });
    const api = createParticipant({ label: "API", icon: "server" });
    const message = (
        from: SequenceParticipant,
        to: SequenceParticipant,
        text: string,
        kind: MessageKind = "sync",
    ): SequenceStep => ({
        id: createPartId(),
        type: "message",
        from: from.id,
        to: to.id,
        label: text,
        kind,
    });
    return {
        title: "Sequence",
        locked: false,
        numbered: false,
        animated: false,
        preset: "default",
        participants: [user, app, api],
        steps: [
            message(user, app, "Open page"),
            message(app, api, "GET /items"),
            message(api, app, "200 OK", "reply"),
            message(app, user, "Show items", "reply"),
        ],
    };
}

// Writes new text into the title or one part and keeps a name that would turn out empty
export function setPartText(
    data: SequenceNodeData,
    partId: string,
    value: string,
): SequenceNodeData {
    const text = value.trim();
    if (partId === "title") return text ? { ...data, title: text } : data;
    if (data.participants.some((item) => item.id === partId)) {
        if (!text) return data;
        return {
            ...data,
            participants: data.participants.map((item) =>
                item.id === partId ? { ...item, label: text } : item,
            ),
        };
    }
    return {
        ...data,
        steps: data.steps.map((step) => {
            if (step.id !== partId || step.type === "close") return step;
            return step.type === "note" ? { ...step, text } : { ...step, label: text };
        }),
    };
}

export function createMessage(from: string, to: string, kind: MessageKind = "sync"): SequenceStep {
    return { id: createPartId(), type: "message", from, to, label: "", kind };
}

// Answers a call when the receiver is still waiting for the sender at that gap
export function messageKindAt(
    data: SequenceNodeData,
    gap: number,
    from: string,
    to: string,
): MessageKind {
    type Call = { caller: string; callee: string };
    let calls: Call[] = [];
    const frames: Call[][] = [];
    for (const step of data.steps.slice(0, gap)) {
        if (step.type === "open") frames.push(calls);
        // Every section starts from the calls that were open before the fragment
        if (step.type === "else") calls = frames.at(-1) ?? calls;
        if (step.type === "close") frames.pop();
        if (step.type !== "message" || step.from === step.to) continue;
        if (step.kind === "sync") calls = [...calls, { caller: step.from, callee: step.to }];
        if (step.kind === "reply") {
            const found = calls.findLastIndex(
                (call) => call.caller === step.to && call.callee === step.from,
            );
            // Later calls to the same participant end together with the answered one
            if (found >= 0) {
                calls = calls.filter((call, at) => at < found || call.callee !== step.from);
            }
        }
    }
    return from !== to && calls.some((call) => call.caller === to && call.callee === from)
        ? "reply"
        : "sync";
}

export function setMessageEnd(
    data: SequenceNodeData,
    messageId: string,
    end: "from" | "to",
    participantId: string,
): SequenceNodeData {
    return {
        ...data,
        steps: data.steps.map((step) =>
            step.id === messageId && step.type === "message"
                ? { ...step, [end]: participantId }
                : step,
        ),
    };
}

export function addParticipant(
    data: SequenceNodeData,
    participant: SequenceParticipant,
): SequenceNodeData {
    if (data.participants.length >= SEQUENCE_MAX_PARTICIPANTS) return data;
    return { ...data, participants: [...data.participants, participant] };
}
