import type { ComponentIconName } from "@/features/diagram/nodes/component/component-icon-names";
import {
    componentColorPresets,
    type ComponentColorPreset,
} from "@/features/diagram/nodes/component/component-node.types";
import {
    createPartId,
    fragmentKinds,
    messageKinds,
    normalizeSequenceData,
    participantShapes,
    SEQUENCE_LABEL_MAX_LENGTH,
    SEQUENCE_MAX_PARTICIPANTS,
    SEQUENCE_MAX_STEPS,
    SEQUENCE_NOTE_MAX_LENGTH,
    SEQUENCE_PARTICIPANT_MAX_LENGTH,
    splittableFragments,
    type SequenceNodeData,
    type SequenceStep,
} from "./sequence-model";

type Json = Record<string, unknown>;
type Report = (problem: string) => void;
// Returns the icon or null after it has reported what is wrong with the name
type ReadIcon = (where: string, value: unknown) => ComponentIconName | null;

function isRecord(value: unknown): value is Json {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Turns the nested form an agent writes into the flat rows Arko stores
export function readSequenceSpec(
    where: string,
    value: unknown,
    title: string,
    locked: boolean,
    report: Report,
    readIcon: ReadIcon,
): SequenceNodeData | undefined {
    if (!isRecord(value)) {
        report(`${where} field "sequence" must be an object with "participants" and "messages".`);
        return undefined;
    }
    let failed = false;
    const add: Report = (problem) => {
        failed = true;
        report(problem);
    };
    const onlyKeys = (spot: string, item: Json, allowed: readonly string[]) => {
        for (const key of Object.keys(item)) {
            if (!allowed.includes(key)) {
                add(`${spot} has unknown field "${key}". Allowed are ${allowed.join(", ")}.`);
            }
        }
    };
    const text = (spot: string, field: string, raw: unknown, max: number, required = false) => {
        if (raw === undefined && !required) return "";
        if (typeof raw !== "string" || (required && !raw.trim())) {
            add(`${spot} field "${field}" must be a text.`);
            return "";
        }
        if (raw.trim().length > max) {
            add(`${spot} field "${field}" is longer than ${max} characters.`);
        }
        return raw.trim();
    };
    const choice = <T extends string>(
        spot: string,
        field: string,
        raw: unknown,
        allowed: readonly T[],
        fallback: T,
    ): T => {
        if (raw === undefined) return fallback;
        const found = allowed.find((item) => item === String(raw).trim().toLowerCase());
        if (!found) add(`${spot} field "${field}" must be one of ${allowed.join(", ")}.`);
        return found ?? fallback;
    };

    const spot = `${where} sequence`;
    onlyKeys(spot, value, ["participants", "messages", "numbered", "animated", "color"]);
    for (const flag of ["numbered", "animated"] as const) {
        if (value[flag] !== undefined && typeof value[flag] !== "boolean") {
            add(`${spot} field "${flag}" must be true or false.`);
        }
    }
    const rawParticipants = Array.isArray(value.participants) ? value.participants : [];
    if (!rawParticipants.length || rawParticipants.length > SEQUENCE_MAX_PARTICIPANTS) {
        add(
            `${spot} field "participants" must be a list of 1 to ${SEQUENCE_MAX_PARTICIPANTS} participants.`,
        );
    }
    const ids = new Set<string>();
    const participants = rawParticipants.flatMap((raw, index) => {
        const here = `${spot} participants[${index}]`;
        const item: Json = typeof raw === "string" ? { id: raw } : isRecord(raw) ? raw : {};
        onlyKeys(here, item, ["id", "label", "shape", "icon", "color"]);
        const id = text(here, "id", item.id, 64, true);
        if (!id) return [];
        if (ids.has(id)) add(`${here} reuses the id "${id}".`);
        ids.add(id);
        return [
            {
                id,
                label:
                    text(here, "label", item.label, SEQUENCE_PARTICIPANT_MAX_LENGTH) ||
                    id.slice(0, SEQUENCE_PARTICIPANT_MAX_LENGTH),
                shape: choice(here, "shape", item.shape, participantShapes, "rectangle"),
                icon: item.icon === undefined ? null : readIcon(here, item.icon),
                preset: choice<ComponentColorPreset>(
                    here,
                    "color",
                    item.color,
                    componentColorPresets,
                    "default",
                ),
            },
        ];
    });
    const participant = (here: string, field: string, raw: unknown) => {
        const id = text(here, field, raw, 64, true);
        if (id && !ids.has(id)) {
            add(
                `${here} field "${field}" uses the participant "${id}" that is not listed. Listed are ${[...ids].join(", ")}.`,
            );
        }
        return id;
    };

    const steps: SequenceStep[] = [];
    const readMessages = (here: string, raw: unknown, depth: number) => {
        if (!Array.isArray(raw)) {
            add(`${here} must be a list of messages.`);
            return;
        }
        if (depth > 6) {
            add(`${here} is nested more than six fragments deep.`);
            return;
        }
        raw.forEach((item, index) => {
            const at = `${here}[${index}]`;
            if (!isRecord(item)) {
                add(`${at} must be an object with "from" and "to", "note" or "fragment".`);
                return;
            }
            if (item.fragment !== undefined) {
                onlyKeys(at, item, ["fragment", "label", "messages", "else"]);
                const kind = choice(at, "fragment", item.fragment, fragmentKinds, "opt");
                steps.push({
                    id: createPartId(),
                    type: "open",
                    kind,
                    label: text(at, "label", item.label, SEQUENCE_LABEL_MAX_LENGTH),
                });
                readMessages(`${at} messages`, item.messages, depth + 1);
                if (item.else !== undefined) {
                    if (!splittableFragments.includes(kind)) {
                        add(
                            `${at} is a ${kind} and has no "else". Only ${splittableFragments.join(", ")} can be split.`,
                        );
                    } else if (!Array.isArray(item.else)) {
                        add(`${at} field "else" must be a list of { "label", "messages" }.`);
                    } else {
                        item.else.forEach((section, order) => {
                            const inner = `${at} else[${order}]`;
                            if (!isRecord(section)) {
                                add(`${inner} must be an object with "messages".`);
                                return;
                            }
                            onlyKeys(inner, section, ["label", "messages"]);
                            steps.push({
                                id: createPartId(),
                                type: "else",
                                label: text(
                                    inner,
                                    "label",
                                    section.label,
                                    SEQUENCE_LABEL_MAX_LENGTH,
                                ),
                            });
                            readMessages(`${inner} messages`, section.messages, depth + 1);
                        });
                    }
                }
                steps.push({ id: createPartId(), type: "close" });
                return;
            }
            if (item.note !== undefined) {
                onlyKeys(at, item, ["note", "over"]);
                const over = Array.isArray(item.over) ? item.over : [item.over];
                if (over.length > 2) {
                    add(`${at} field "over" takes one participant or the first and the last one.`);
                }
                steps.push({
                    id: createPartId(),
                    type: "note",
                    text: text(at, "note", item.note, SEQUENCE_NOTE_MAX_LENGTH, true),
                    over: over.slice(0, 2).map((id) => participant(at, "over", id)),
                });
                return;
            }
            onlyKeys(at, item, ["from", "to", "label", "type"]);
            steps.push({
                id: createPartId(),
                type: "message",
                from: participant(at, "from", item.from),
                to: participant(at, "to", item.to),
                label: text(at, "label", item.label, SEQUENCE_LABEL_MAX_LENGTH),
                kind: choice(at, "type", item.type, messageKinds, "sync"),
            });
        });
    };
    readMessages(`${spot} messages`, value.messages ?? [], 0);
    if (steps.length > SEQUENCE_MAX_STEPS) {
        add(
            `${spot} has ${steps.length} rows and the limit is ${SEQUENCE_MAX_STEPS}. A fragment counts as two rows.`,
        );
    }
    const preset = choice<ComponentColorPreset>(
        spot,
        "color",
        value.color,
        componentColorPresets,
        "default",
    );
    if (failed) return undefined;
    return normalizeSequenceData({
        title,
        locked,
        numbered: value.numbered === true,
        animated: value.animated === true,
        preset,
        participants,
        steps,
    });
}

// The reverse of the reader so an agent can change a sequence and send it back
export function exportSequenceSpec(data: SequenceNodeData): Json {
    const root: Json[] = [];
    const stack: { fragment: Json; list: Json[] }[] = [];
    const list = () => stack.at(-1)?.list ?? root;
    for (const step of data.steps) {
        if (step.type === "message") {
            list().push({
                from: step.from,
                to: step.to,
                ...(step.label ? { label: step.label } : {}),
                ...(step.kind === "sync" ? {} : { type: step.kind }),
            });
        } else if (step.type === "note") {
            list().push({ note: step.text, over: step.over });
        } else if (step.type === "open") {
            const messages: Json[] = [];
            const fragment: Json = {
                fragment: step.kind,
                ...(step.label ? { label: step.label } : {}),
                messages,
            };
            list().push(fragment);
            stack.push({ fragment, list: messages });
        } else if (step.type === "else") {
            const current = stack.at(-1);
            if (!current) continue;
            const messages: Json[] = [];
            const sections = (current.fragment.else ??= []) as Json[];
            sections.push({ ...(step.label ? { label: step.label } : {}), messages });
            current.list = messages;
        } else {
            stack.pop();
        }
    }
    return {
        ...(data.numbered ? { numbered: true } : {}),
        ...(data.animated ? { animated: true } : {}),
        ...(data.preset === "default" ? {} : { color: data.preset }),
        participants: data.participants.map((item) => ({
            id: item.id,
            label: item.label,
            ...(item.shape === "rectangle" ? {} : { shape: item.shape }),
            ...(item.icon ? { icon: item.icon } : {}),
            ...(item.preset === "default" ? {} : { color: item.preset }),
        })),
        messages: root,
    };
}
