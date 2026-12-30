import type {
    ParticipantShape,
    SequenceMessage,
    SequenceNodeData,
    SequenceParticipant,
    SequenceStep,
} from "./sequence-model";

// Every size here is in canvas pixels and the drawing must use these same numbers
export const SEQUENCE_PADDING = 24;
// The sides are wider so the add button after the last participant stays clear of the border
export const SEQUENCE_SIDE_PADDING = 40;
export const DATABASE_CAP = 11;
// Height of each shape and the room it needs beside the name
const shapeSizes: Record<ParticipantShape, { height: number; extra: number }> = {
    rectangle: { height: 48, extra: 0 },
    actor: { height: 72, extra: 0 },
    database: { height: 72, extra: 8 },
    queue: { height: 48, extra: 28 },
};
export const ACTIVATION_WIDTH = 10;
export const SELF_MESSAGE_WIDTH = 36;
export const SELF_MESSAGE_HEIGHT = 22;
export const FRAGMENT_TAG_HEIGHT = 22;
const COLUMN_GAP = 56;
const MESSAGE_ROW = 46;
const SELF_ROW = 64;
const LABEL_MAX_WIDTH = 320;
const NOTE_TEXT_WIDTH = 160;
const NOTE_LINE = 18;
const CHAR_WIDTH = 7;
// Names of participants use a larger font than labels
const NAME_CHAR_WIDTH = 8.5;

// Text is estimated and not measured so the server and the browser agree on every place
export function estimateTextWidth(text: string) {
    return Math.min(LABEL_MAX_WIDTH, Math.ceil(text.length * CHAR_WIDTH));
}

type Row = { id: string; index: number; top: number; bottom: number };
type Column = {
    id: string;
    x: number;
    left: number;
    width: number;
    top: number;
    height: number;
};
type MessageBox = {
    id: string;
    index: number;
    number: number;
    kind: SequenceMessage["kind"];
    label: string;
    self: boolean;
    // Ends sit on the edge of an activation bar when there is one
    x1: number;
    x2: number;
    y: number;
    labelLeft: number;
    labelWidth: number;
    labelTop: number;
};
type Activation = { participantId: string; x: number; top: number; bottom: number };
type FragmentBox = {
    id: string;
    kind: string;
    label: string;
    left: number;
    top: number;
    width: number;
    height: number;
    sections: { id: string; label: string; y: number }[];
};
type NoteBox = {
    id: string;
    text: string;
    left: number;
    top: number;
    width: number;
    height: number;
};

export type SequenceLayout = {
    width: number;
    height: number;
    columns: Column[];
    participantTop: number;
    lifelineTop: number;
    lifelineBottom: number;
    rows: Row[];
    messages: MessageBox[];
    activations: Activation[];
    fragments: FragmentBox[];
    notes: NoteBox[];
};

function participantWidth({ label, icon, shape }: SequenceParticipant) {
    const text = Math.ceil(label.length * NAME_CHAR_WIDTH) + (icon ? 28 : 0) + 30;
    return Math.max(112, Math.min(280, text)) + shapeSizes[shape].extra;
}

// Distances between neighbouring lifelines wide enough for boxes and labels
function columnGaps(data: SequenceNodeData, widths: number[], at: Map<string, number>) {
    const gaps = widths.slice(1).map((width, index) => (width + widths[index]) / 2 + COLUMN_GAP);
    const messages = data.steps
        .filter((step): step is SequenceMessage => step.type === "message")
        .map((step) => {
            const a = at.get(step.from)!;
            const b = at.get(step.to)!;
            const text = estimateTextWidth(step.label) + (data.numbered ? 24 : 0);
            // A message to itself needs room before the next lifeline
            return a === b
                ? { first: a, last: a + 1, need: SELF_MESSAGE_WIDTH + text + 32 }
                : { first: Math.min(a, b), last: Math.max(a, b), need: text + 48 };
        })
        // Short spans first so long ones only add what is still missing
        .sort((x, y) => x.last - x.first - (y.last - y.first));
    for (const { first, last, need } of messages) {
        if (last > gaps.length) continue;
        const span = gaps.slice(first, last).reduce((sum, gap) => sum + gap, 0);
        const extra = Math.max(0, need - span) / (last - first);
        for (let index = first; index < last; index += 1) gaps[index] += extra;
    }
    return gaps.map(Math.ceil);
}

function noteLines(text: string, width: number) {
    const perLine = Math.max(1, Math.floor((width - 20) / CHAR_WIDTH));
    return text
        .split("\n")
        .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / perLine)), 0);
}

export function layoutSequence(data: SequenceNodeData): SequenceLayout {
    const at = new Map(data.participants.map((item, index) => [item.id, index]));
    const widths = data.participants.map(participantWidth);
    const gaps = columnGaps(data, widths, at);
    const centers = widths.map((_, index) =>
        gaps.slice(0, index).reduce((sum, gap) => sum + gap, 0),
    );

    // Edges of everything drawn so the block can grow around it
    let minX = Math.min(...centers.map((x, index) => x - widths[index] / 2));
    let maxX = Math.max(...centers.map((x, index) => x + widths[index] / 2));
    const include = (left: number, right: number) => {
        minX = Math.min(minX, left);
        maxX = Math.max(maxX, right);
    };

    const participantTop = SEQUENCE_PADDING;
    // Every shape stands on the same line so all lifelines start together
    const headHeight = Math.max(...data.participants.map((item) => shapeSizes[item.shape].height));
    const lifelineTop = participantTop + headHeight;
    let cursor = lifelineTop + 12;

    const rows: Row[] = [];
    const messages: MessageBox[] = [];
    const notes: NoteBox[] = [];
    const fragments: FragmentBox[] = [];
    const activations: (Activation & { depth: number })[] = [];
    const openBars: { bar: Activation & { depth: number }; caller: string }[] = [];
    // The bar a reply closed last for each pair of caller and callee
    const closedBars = new Map<string, { bar: Activation; path: Map<string, number> }>();
    const lastTouch = new Map<string, number>();
    type Frame = {
        id: string;
        kind: string;
        label: string;
        top: number;
        left: number;
        right: number;
        depthBelow: number;
        section: number;
        sections: FragmentBox["sections"];
    };
    const frames: Frame[] = [];
    // Lets every open fragment know how far its content reaches
    const reach = (left: number, right: number) => {
        for (const frame of frames) {
            frame.left = Math.min(frame.left, left);
            frame.right = Math.max(frame.right, right);
        }
        include(left, right);
    };
    const barsOn = (id: string) => openBars.filter((item) => item.bar.participantId === id);

    const place = (step: SequenceStep, height: number, index: number) => {
        rows.push({ id: step.id, index, top: cursor, bottom: cursor + height });
        const top = cursor;
        cursor += height;
        return top;
    };

    data.steps.forEach((step, index) => {
        if (step.type === "open") {
            for (const [depth, frame] of [...frames].reverse().entries()) {
                frame.depthBelow = Math.max(frame.depthBelow, depth + 1);
            }
            const top = place(step, 38, index);
            frames.push({
                id: step.id,
                kind: step.kind,
                label: step.label,
                top: top + 8,
                left: Infinity,
                right: -Infinity,
                depthBelow: 0,
                section: 0,
                sections: [],
            });
            return;
        }
        if (step.type === "else") {
            const top = place(step, 34, index);
            const frame = frames.at(-1);
            if (!frame) return;
            frame.section += 1;
            frame.sections.push({ id: step.id, label: step.label, y: top + 8 });
            return;
        }
        if (step.type === "close") {
            const top = place(step, 20, index);
            const frame = frames.pop();
            if (!frame) return;
            const empty = frame.left === Infinity;
            // An outer frame is wider than the ones inside it so their borders never touch
            const inset = 28 + frame.depthBelow * 12;
            const left = (empty ? centers[0] : frame.left) - inset;
            const wanted = estimateTextWidth(frame.kind) + estimateTextWidth(frame.label) + 48;
            const right = Math.max(
                (empty ? centers.at(-1)! : frame.right) + inset,
                left + Math.max(160, wanted),
            );
            include(left, right);
            fragments.push({
                id: frame.id,
                kind: frame.kind,
                label: frame.label,
                left,
                top: frame.top,
                width: right - left,
                height: top + 12 - frame.top,
                sections: frame.sections,
            });
            return;
        }
        if (step.type === "note") {
            const xs = step.over.map((id) => centers[at.get(id)!]);
            const first = Math.min(...xs);
            const last = Math.max(...xs);
            const width = Math.max(NOTE_TEXT_WIDTH, last - first + 48);
            const left = (first + last) / 2 - width / 2;
            const height = noteLines(step.text, width) * NOTE_LINE + 14;
            const top = place(step, height + 14, index);
            notes.push({ id: step.id, text: step.text, left, top: top + 7, width, height });
            reach(left, left + width);
            return;
        }

        const from = centers[at.get(step.from)!];
        const to = centers[at.get(step.to)!];
        const self = step.from === step.to;
        const top = place(step, self ? SELF_ROW : MESSAGE_ROW, index);
        const y = top + 32;
        const half = ACTIVATION_WIDTH / 2;
        // The real ends are found once every bar has its final height
        const x1 = from + (self ? half * (barsOn(step.from).length + 1) : 0);
        const x2 = self ? x1 : to;
        if (step.kind === "sync" && !self) {
            const bar = {
                participantId: step.to,
                x: 0,
                top: y,
                bottom: y,
                depth: barsOn(step.to).length,
            };
            bar.x = to + bar.depth * half - half;
            activations.push(bar);
            openBars.push({ bar, caller: step.from });
        }
        if (step.kind === "reply" && !self) {
            const pair = `${step.to} ${step.from}`;
            const path = new Map(frames.map((frame) => [frame.id, frame.section]));
            const found = openBars.findLastIndex(
                (item) => item.bar.participantId === step.from && item.caller === step.to,
            );
            if (found >= 0) {
                const { bar } = openBars[found];
                bar.bottom = y;
                closedBars.set(pair, { bar, path });
                openBars.splice(found, 1);
                // A nested bar nobody answered ends together with the bar it sits on
                for (let i = openBars.length - 1; i >= found; i -= 1) {
                    const inner = openBars[i].bar;
                    if (inner.participantId !== step.from || inner.depth <= bar.depth) continue;
                    inner.bottom = y;
                    openBars.splice(i, 1);
                }
            } else {
                // Another section of the same fragment answers the same call
                const closed = closedBars.get(pair);
                const sibling = [...path].some(
                    ([id, section]) => closed?.path.has(id) && closed.path.get(id) !== section,
                );
                if (closed && sibling) closed.bar.bottom = y;
            }
        }
        lastTouch.set(step.from, y);
        lastTouch.set(step.to, y);

        const text = estimateTextWidth(step.label) + (data.numbered ? 24 : 0);
        if (self) {
            const labelLeft = x1 + SELF_MESSAGE_WIDTH + 8;
            messages.push({
                id: step.id,
                index,
                number: messages.length + 1,
                kind: step.kind,
                label: step.label,
                self,
                x1,
                x2,
                y: top + 20,
                labelLeft,
                labelWidth: text + 8,
                labelTop: top + 21,
            });
            reach(from, labelLeft + text + 8);
        } else {
            const left = Math.min(x1, x2);
            messages.push({
                id: step.id,
                index,
                number: messages.length + 1,
                kind: step.kind,
                label: step.label,
                self,
                x1,
                x2,
                y,
                labelLeft: left + 12,
                labelWidth: Math.abs(x2 - x1) - 24,
                labelTop: y - 23,
            });
            reach(Math.min(from, to), Math.max(from, to));
        }
    });

    // A call that is never answered stays active until its participant is last used
    for (const { bar } of openBars) {
        bar.bottom = Math.max(lastTouch.get(bar.participantId) ?? bar.top, bar.top) + 16;
    }
    for (const bar of activations) bar.bottom = Math.max(bar.bottom, bar.top + 16);

    // Arrows are cut at the outer edge of the final bars since a bar can grow after its message
    data.steps.forEach((step, index) => {
        if (step.type !== "message") return;
        const message = messages.find((item) => item.index === index)!;
        const edge = (id: string, side: number) => {
            const center = centers[at.get(id)!];
            const edges = activations
                .filter(
                    (bar) =>
                        bar.participantId === id && bar.top <= message.y && bar.bottom >= message.y,
                )
                .map((bar) => (side > 0 ? bar.x + ACTIVATION_WIDTH : bar.x));
            return side > 0 ? Math.max(center, ...edges) : Math.min(center, ...edges);
        };
        if (message.self) {
            message.x1 = message.x2 = edge(step.from, 1);
            message.labelLeft = message.x1 + SELF_MESSAGE_WIDTH + 8;
            return;
        }
        const side = message.x2 > message.x1 ? 1 : -1;
        message.x1 = edge(step.from, side);
        message.x2 = edge(step.to, -side);
        message.labelLeft = Math.min(message.x1, message.x2) + 12;
        message.labelWidth = Math.abs(message.x2 - message.x1) - 24;
    });

    const lifelineBottom = cursor + 20;
    const shift = SEQUENCE_SIDE_PADDING - minX;
    const width = Math.ceil(
        Math.max(
            maxX - minX + SEQUENCE_SIDE_PADDING * 2,
            estimateTextWidth(data.title) + SEQUENCE_SIDE_PADDING * 2,
        ),
    );
    return {
        width,
        height: Math.ceil(lifelineBottom + SEQUENCE_PADDING),
        columns: data.participants.map((item, index) => ({
            id: item.id,
            x: centers[index] + shift,
            left: centers[index] - widths[index] / 2 + shift,
            width: widths[index],
            top: lifelineTop - shapeSizes[item.shape].height,
            height: shapeSizes[item.shape].height,
        })),
        participantTop,
        lifelineTop,
        lifelineBottom,
        rows,
        messages: messages.map((item) => ({
            ...item,
            x1: item.x1 + shift,
            x2: item.x2 + shift,
            labelLeft: item.labelLeft + shift,
        })),
        activations: activations.map(({ participantId, x, top, bottom }) => ({
            participantId,
            x: x + shift,
            top,
            bottom,
        })),
        // Outer fragments come first so inner ones are drawn on top
        fragments: fragments
            .map((item) => ({ ...item, left: item.left + shift }))
            .sort((a, b) => a.top - b.top),
        notes: notes.map((item) => ({ ...item, left: item.left + shift })),
    };
}

// The gap a pointer at that height falls in as an index into the steps
export function stepGapAt(layout: SequenceLayout, y: number) {
    const row = layout.rows.find((item) => y < (item.top + item.bottom) / 2);
    return row ? row.index : layout.rows.length;
}

// The height of the line that shows where a dropped message will land
export function gapPosition(layout: SequenceLayout, gap: number) {
    return layout.rows[gap]?.top ?? layout.rows.at(-1)?.bottom ?? layout.lifelineTop + 12;
}

// The participant whose lifeline is nearest to the pointer
export function nearestColumn(layout: SequenceLayout, x: number) {
    return layout.columns.reduce((best, column) =>
        Math.abs(column.x - x) < Math.abs(best.x - x) ? column : best,
    );
}
