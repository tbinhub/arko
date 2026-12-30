import { componentColorPresets } from "@/features/diagram/nodes/component/component-node.types";
import {
    createParticipant,
    createPartId,
    normalizeSequenceData,
    SEQUENCE_LABEL_MAX_LENGTH,
    SEQUENCE_MAX_PARTICIPANTS,
    SEQUENCE_MAX_STEPS,
    SEQUENCE_NOTE_MAX_LENGTH,
    SEQUENCE_PARTICIPANT_MAX_LENGTH,
    SEQUENCE_TITLE_MAX_LENGTH,
    splittableFragments,
    type FragmentKind,
    type MessageKind,
    type ParticipantShape,
    type SequenceNodeData,
    type SequenceParticipant,
    type SequenceStep,
} from "./sequence-model";

const INDENT = "  ";
const arrows: Record<MessageKind, string> = { sync: "->>", reply: "-->>", async: "-)" };
const sectionWords: Partial<Record<FragmentKind, string>> = {
    alt: "else",
    par: "and",
    critical: "option",
};
// Words that start a statement and so cannot name a participant
const reserved = new Set(
    "participant actor note alt else opt loop par and break critical option end rect box title autonumber activate deactivate create destroy".split(
        " ",
    ),
);

function escapeText(text: string) {
    return text.replace(/[#;]/g, (found) => `#${found.charCodeAt(0)};`).replace(/\r?\n/g, "<br/>");
}

function unescapeText(text: string) {
    return text
        .trim()
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

// Short names made from the labels so the code reads well
function aliases(participants: readonly SequenceParticipant[]) {
    const used = new Set<string>();
    return new Map(
        participants.map((item) => {
            const base = item.label.replace(/[^\p{L}\p{N}_]/gu, "") || "P";
            let name = base;
            for (let n = 2; used.has(name) || reserved.has(name.toLowerCase()); n += 1) {
                name = `${base}${n}`;
            }
            used.add(name);
            return [item.id, name];
        }),
    );
}

export function toMermaid(data: SequenceNodeData): string {
    const names = aliases(data.participants);
    const lines = ["sequenceDiagram"];
    if (data.preset !== "default") lines.push(`${INDENT}%% palette ${data.preset}`);
    lines.push(`${INDENT}title ${escapeText(data.title)}`);
    if (data.numbered) lines.push(`${INDENT}autonumber`);
    for (const item of data.participants) {
        const name = names.get(item.id)!;
        const word = item.shape === "actor" ? "actor" : "participant";
        const type =
            item.shape === "database" || item.shape === "queue"
                ? `@{ "type": "${item.shape}" }`
                : "";
        const label = name === item.label ? "" : ` as ${escapeText(item.label)}`;
        lines.push(`${INDENT}${word} ${name}${type}${label}`);
    }
    const open: FragmentKind[] = [];
    const add = (text: string, depth = open.length) =>
        lines.push(`${INDENT.repeat(depth + 1)}${text}`.trimEnd());
    for (const step of data.steps) {
        if (step.type === "message") {
            add(
                `${names.get(step.from)}${arrows[step.kind]}${names.get(step.to)}: ${escapeText(step.label)}`,
            );
        } else if (step.type === "note") {
            const over = step.over.map((id) => names.get(id)).join(",");
            add(`Note over ${over}: ${escapeText(step.text)}`);
        } else if (step.type === "open") {
            add(`${step.kind} ${escapeText(step.label)}`);
            open.push(step.kind);
        } else if (step.type === "else") {
            const word = sectionWords[open.at(-1)!] ?? "else";
            add(`${word} ${escapeText(step.label)}`, open.length - 1);
        } else {
            open.pop();
            add("end");
        }
    }
    return lines.join("\n");
}

export type MermaidResult =
    { ok: true; data: SequenceNodeData } | { ok: false; line: number; message: string };

class Problem extends Error {}

const messageLine = /^(.+?)\s*(-->>|->>|--x|-x|--\)|-\)|-->|->)\s*[+-]?\s*([^:]+?)\s*:(.*)$/;
const arrowKinds: Record<string, MessageKind> = {
    "->>": "sync",
    "->": "sync",
    "-x": "sync",
    "-)": "async",
    "-->>": "reply",
    "-->": "reply",
    "--x": "reply",
    "--)": "reply",
};

function limited(text: string, max: number, what: string) {
    if (text.length > max) throw new Problem(`${what} is over ${max} characters`);
    return text;
}

/**
 * Reads a Mermaid sequence diagram into Arko data. Mermaid has no icons and no color per
 * participant, so those are taken from the participant of the same name in the previous data.
 */
export function fromMermaid(code: string, previous: SequenceNodeData): MermaidResult {
    const participants = new Map<string, SequenceParticipant>();
    const steps: SequenceStep[] = [];
    // A null entry is a box or rect block which Arko reads through
    const blocks: (FragmentKind | null)[] = [];
    let { title, preset } = previous;
    let numbered = false;
    let started = false;
    let frontmatter = false;

    const known = new Set<string>();
    const oldNames = aliases(previous.participants);
    const keepFrom = (name: string, label: string) => {
        const free = previous.participants.filter((item) => !known.has(item.id));
        const found =
            free.find((item) => item.label === label) ??
            free.find((item) => oldNames.get(item.id) === name);
        if (found) known.add(found.id);
        return found;
    };
    const declare = (name: string, label: string, shape?: ParticipantShape) => {
        const existing = participants.get(name);
        if (existing) {
            if (shape) existing.shape = shape;
            return existing;
        }
        if (participants.size >= SEQUENCE_MAX_PARTICIPANTS) {
            throw new Problem(`Max ${SEQUENCE_MAX_PARTICIPANTS} participants`);
        }
        limited(label, SEQUENCE_PARTICIPANT_MAX_LENGTH, "Name");
        const before = keepFrom(name, label);
        const item = createParticipant({
            id: before?.id,
            label,
            shape: shape ?? before?.shape,
            icon: before?.icon,
            preset: before?.preset,
        });
        participants.set(name, item);
        return item;
    };
    const who = (name: string) => declare(name.trim(), unescapeText(name)).id;
    const addStep = (step: SequenceStep) => {
        if (steps.length >= SEQUENCE_MAX_STEPS) {
            throw new Problem(`Max ${SEQUENCE_MAX_STEPS} rows`);
        }
        steps.push(step);
    };

    const readLine = (line: string) => {
        if (line === "---") {
            frontmatter = !frontmatter;
            return;
        }
        if (frontmatter) {
            const found = /^title:\s*(.+)$/.exec(line);
            if (found) title = unescapeText(found[1]);
            return;
        }
        if (!line || line.startsWith("```")) return;
        if (line.startsWith("%%")) {
            const found = /^%%\s*palette\s+(\S+)/i.exec(line);
            if (!found) return;
            const color = componentColorPresets.find((item) => item === found[1].toLowerCase());
            if (!color) {
                throw new Problem("Unknown palette color");
            }
            preset = color;
            return;
        }
        if (!started) {
            if (line !== "sequenceDiagram") {
                throw new Problem("Start with sequenceDiagram");
            }
            started = true;
            return;
        }

        const word = line.split(/[\s:]/, 1)[0].toLowerCase();
        const rest = line.slice(word.length).trim();
        if (word === "autonumber") {
            numbered = rest !== "off";
            return;
        }
        if (word === "title") {
            const text = unescapeText(rest.replace(/^:\s*/, ""));
            title = limited(text, SEQUENCE_TITLE_MAX_LENGTH, "Title") || title;
            return;
        }
        const ignored = ["activate", "deactivate", "destroy", "link", "links", "properties"];
        if (ignored.includes(word) || word === "acctitle" || word === "accdescr") return;
        const declared = /^(?:create\s+)?(participant|actor)\s+(.+)$/i.exec(line);
        if (declared) {
            const type = /@\{[^}]*?"?type"?\s*:\s*"([a-z]+)"[^}]*\}/i.exec(declared[2])?.[1];
            const [name, ...label] = declared[2].replace(/\s*@\{[^}]*\}/, "").split(/\s+as\s+/);
            const shape: ParticipantShape =
                declared[1].toLowerCase() === "actor"
                    ? "actor"
                    : type === "database" || type === "queue"
                      ? type
                      : "rectangle";
            declare(name.trim(), unescapeText(label.join(" as ") || name), shape);
            return;
        }
        const note = /^note\s+(over|left of|right of)\s+([^:]+):(.*)$/i.exec(line);
        if (note) {
            const names = note[2].split(",").filter((name) => name.trim());
            if (!names.length || names.length > 2) {
                throw new Problem("A note needs 1 or 2 names");
            }
            const text = limited(unescapeText(note[3]), SEQUENCE_NOTE_MAX_LENGTH, "Note");
            addStep({ id: createPartId(), type: "note", over: names.map(who), text });
            return;
        }
        const fragment = (word === "par_over" ? "par" : word) as FragmentKind;
        if (["alt", "opt", "loop", "par", "break", "critical"].includes(fragment)) {
            const label = limited(unescapeText(rest), SEQUENCE_LABEL_MAX_LENGTH, "Condition");
            blocks.push(fragment);
            addStep({ id: createPartId(), type: "open", kind: fragment, label });
            return;
        }
        if (word === "else" || word === "and" || word === "option") {
            const kind = blocks.at(-1);
            if (!kind || !splittableFragments.includes(kind) || sectionWords[kind] !== word) {
                throw new Problem(`Misplaced "${word}"`);
            }
            const label = limited(unescapeText(rest), SEQUENCE_LABEL_MAX_LENGTH, "Condition");
            addStep({ id: createPartId(), type: "else", label });
            return;
        }
        if (word === "box" || word === "rect") {
            blocks.push(null);
            return;
        }
        if (word === "end") {
            if (!blocks.length) throw new Problem('Extra "end"');
            if (blocks.pop()) addStep({ id: createPartId(), type: "close" });
            return;
        }
        const message = messageLine.exec(line);
        if (message) {
            const label = limited(unescapeText(message[4]), SEQUENCE_LABEL_MAX_LENGTH, "Message");
            addStep({
                id: createPartId(),
                type: "message",
                from: who(message[1]),
                to: who(message[3]),
                label,
                kind: arrowKinds[message[2]],
            });
            return;
        }
        throw new Problem("Syntax is not valid");
    };

    const lines = code.split(/\r?\n/);
    for (const [index, line] of lines.entries()) {
        try {
            readLine(line.trim());
        } catch (error) {
            if (!(error instanceof Problem)) throw error;
            return { ok: false, line: index + 1, message: error.message };
        }
    }
    const fail = (message: string): MermaidResult => ({ ok: false, line: lines.length, message });
    if (!started) return fail("Start with sequenceDiagram");
    if (blocks.length) return fail('Missing "end"');
    if (!participants.size) return fail("Add a participant");

    return {
        ok: true,
        data: normalizeSequenceData({
            title,
            locked: previous.locked,
            numbered,
            animated: previous.animated,
            preset,
            participants: [...participants.values()],
            steps,
        }),
    };
}
