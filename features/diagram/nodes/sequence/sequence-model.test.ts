import { describe, expect, it } from "vitest";
import type { ComponentIconName } from "@/features/diagram/nodes/component/component-icon-names";
import {
    addFragmentSection,
    addParticipant,
    createParticipant,
    createStarterSequence,
    insertSteps,
    messageKindAt,
    moveParticipant,
    moveStep,
    normalizeSequenceData,
    removeParticipant,
    removeStep,
    setMessageEnd,
    wrapSteps,
    type SequenceNodeData,
} from "./sequence-model";
import { gapPosition, layoutSequence, nearestColumn, stepGapAt } from "./sequence-layout";
import { exportSequenceSpec, readSequenceSpec } from "./sequence-spec";

const spec = {
    numbered: true,
    participants: [
        { id: "user", label: "Customer", shape: "actor" },
        { id: "web", label: "Web App", icon: "globe" },
        { id: "api", label: "Orders API", icon: "server", color: "blue" },
        { id: "pay", label: "Payments" },
    ],
    messages: [
        { from: "user", to: "web", label: "Place order" },
        { from: "web", to: "api", label: "POST /orders" },
        { from: "api", to: "api", label: "Validate cart" },
        { from: "api", to: "pay", label: "Charge card" },
        {
            fragment: "alt",
            label: "card accepted",
            messages: [
                { from: "pay", to: "api", label: "paid", type: "reply" },
                { from: "api", to: "web", label: "201 Created", type: "reply" },
            ],
            else: [
                {
                    label: "card declined",
                    messages: [
                        { from: "pay", to: "api", label: "declined", type: "reply" },
                        {
                            fragment: "loop",
                            label: "up to 3 times",
                            messages: [{ from: "api", to: "pay", label: "Retry", type: "async" }],
                        },
                        { from: "api", to: "web", label: "402 Payment Required", type: "reply" },
                    ],
                },
            ],
        },
        { note: "Stock is held for ten minutes", over: ["web", "api"] },
        { from: "web", to: "user", label: "Show result", type: "reply" },
    ],
};
const read = (value: unknown, problems: string[] = []) =>
    readSequenceSpec(
        "nodes[0]",
        value,
        "Checkout",
        false,
        (p) => problems.push(p),
        (_where, icon) => icon as ComponentIconName,
    );
const checkout = () => read(spec)!;
const kinds = (data: SequenceNodeData) => data.steps.map((step) => step.type);
const labels = (data: SequenceNodeData) =>
    data.steps.flatMap((step) => (step.type === "message" ? [step.label] : []));

describe("sequence model", () => {
    it("repairs broken data instead of failing", () => {
        const data = normalizeSequenceData({
            participants: [{ id: "a", label: "A" }, { id: "a", label: "copy" }, 5],
            steps: [
                { id: "x", type: "message", from: "a", to: "gone" },
                { id: "c", type: "close" },
                { id: "o", type: "open", kind: "loop", label: "l" },
                { id: "e", type: "else", label: "not allowed in a loop" },
                { id: "o", type: "message", from: "a", to: "a", label: "again" },
            ],
        });
        expect(data.participants).toHaveLength(1);
        expect(kinds(data)).toEqual(["open", "message", "close"]);
        expect(new Set(data.steps.map((step) => step.id)).size).toBe(3);
        expect(normalizeSequenceData(null).participants).toHaveLength(1);
    });
    it("moves a message and shifts the others", () => {
        const data = createStarterSequence();
        const [first] = data.steps;
        expect(labels(moveStep(data, first.id, 3))).toEqual([
            "GET /items",
            "200 OK",
            "Open page",
            "Show items",
        ]);
        expect(moveStep(data, first.id, 0)).toBe(data);
        expect(moveStep(data, first.id, 1)).toBe(data);
        expect(labels(moveStep(data, data.steps[3].id, 0))[0]).toBe("Show items");
    });
    it("moves a whole fragment and never into itself", () => {
        const data = createStarterSequence();
        const wrapped = wrapSteps(data, data.steps[1].id, data.steps[2].id, "alt");
        expect(kinds(wrapped)).toEqual([
            "message",
            "open",
            "message",
            "message",
            "close",
            "message",
        ]);
        const open = wrapped.steps[1].id;
        expect(moveStep(wrapped, open, 3)).toBe(wrapped);
        expect(kinds(moveStep(wrapped, open, 0))).toEqual([
            "open",
            "message",
            "message",
            "close",
            "message",
            "message",
        ]);
        expect(kinds(moveStep(wrapped, open, 6)).at(-1)).toBe("close");
        const split = addFragmentSection(wrapped, open);
        expect(kinds(split).slice(1, 6)).toEqual(["open", "message", "message", "else", "close"]);
        expect(labels(removeStep(split, open))).toEqual(labels(data));
        expect(kinds(removeStep(split, open))).toEqual(Array(4).fill("message"));
    });
    it("grows a wrap until whole fragments are inside", () => {
        const data = checkout();
        const inner = data.steps.find((s) => s.type === "message" && s.label === "paid")!;
        const outer = data.steps.find((s) => s.type === "message" && s.label === "Show result")!;
        const wrapped = wrapSteps(data, inner.id, outer.id, "opt");
        expect(normalizeSequenceData(wrapped)).toEqual(wrapped);
        expect(kinds(wrapped).filter((kind) => kind === "open")).toHaveLength(3);
    });
    it("removes a participant with its messages and keeps the last one", () => {
        const data = removeParticipant(checkout(), "pay");
        expect(data.participants).toHaveLength(3);
        expect(labels(data)).not.toContain("Charge card");
        const single = normalizeSequenceData({ participants: [{ id: "a", label: "A" }] });
        expect(removeParticipant(single, "a")).toBe(single);
        expect(moveParticipant(data, "user", 2).participants.at(-1)?.id).toBe("user");
    });
});

describe("sequence gestures", () => {
    it("answers a call that is still open and otherwise makes a new call", () => {
        const data = createStarterSequence();
        const [user, app, api] = data.participants.map((item) => item.id);
        expect(messageKindAt(data, 2, api, app)).toBe("reply");
        expect(messageKindAt(data, 2, app, api)).toBe("sync");
        expect(messageKindAt(data, 3, api, app)).toBe("sync");
        expect(messageKindAt(data, 3, app, user)).toBe("reply");
        expect(messageKindAt(data, 1, app, app)).toBe("sync");
    });
    it("sees a call again in every section of a fragment", () => {
        const data = checkout();
        const split = data.steps.findIndex((step) => step.type === "else");
        expect(messageKindAt(data, split, "pay", "api")).toBe("sync");
        expect(messageKindAt(data, split + 1, "pay", "api")).toBe("reply");
    });
    it("changes one end of a message", () => {
        const data = createStarterSequence();
        const [user, , api] = data.participants;
        const changed = setMessageEnd(data, data.steps[0].id, "to", api.id);
        expect(changed.steps[0]).toMatchObject({ from: user.id, to: api.id });
        expect(changed.steps.slice(1)).toEqual(data.steps.slice(1));
    });
    it("adds participants up to the limit", () => {
        let data = createStarterSequence();
        for (let i = 0; i < 30; i += 1) data = addParticipant(data, createParticipant());
        expect(data.participants).toHaveLength(20);
    });
});

describe("sequence layout", () => {
    it("keeps every row in order and inside the block", () => {
        const data = checkout();
        const layout = layoutSequence(data);
        expect(layout.rows).toHaveLength(data.steps.length);
        layout.rows.slice(1).forEach((row, i) => expect(row.top).toBe(layout.rows[i].bottom));
        for (const box of [...layout.fragments, ...layout.notes]) {
            expect(box.left).toBeGreaterThanOrEqual(24);
            expect(box.left + box.width).toBeLessThanOrEqual(layout.width - 24 + 1);
        }
        const [outer, inner] = layout.fragments;
        expect(inner.left).toBeGreaterThan(outer.left);
        expect(inner.left + inner.width).toBeLessThan(outer.left + outer.width);
        expect(inner.top + inner.height).toBeLessThan(outer.top + outer.height);
    });
    it("gives labels enough room", () => {
        const data = createStarterSequence();
        const step = data.steps[1];
        if (step.type === "message") step.label = "a long label that needs quite some room";
        const layout = layoutSequence(data);
        expect(layout.messages[1].labelWidth).toBeGreaterThanOrEqual(39 * 7);
    });
    it("draws one bar for a call and stretches it over every answer", () => {
        const layout = layoutSequence(checkout());
        const bars = layout.activations.filter((bar) => bar.participantId === "pay");
        expect(bars).toHaveLength(1);
        const declined = layout.messages.find((m) => m.label === "declined")!;
        expect(bars[0].bottom).toBe(declined.y);
        expect(layout.activations.every((bar) => bar.bottom > bar.top)).toBe(true);
    });
    it("ends arrows on the bars and never lets a nested bar outlive its parent", () => {
        const data = read({
            participants: ["a", "b"],
            messages: [
                { from: "a", to: "b" },
                { from: "a", to: "b" },
                { from: "b", to: "a", type: "reply" },
                { from: "b", to: "a", type: "reply" },
                { from: "a", to: "b" },
                { fragment: "opt", messages: [{ from: "b", to: "b" }] },
            ],
        })!;
        const layout = layoutSequence(data);
        const [outer, nested] = layout.activations;
        expect(nested.top).toBeGreaterThan(outer.top);
        expect(nested.bottom).toBeLessThan(outer.bottom);
        expect(layout.messages[1].x2).toBe(outer.x);
        expect(layout.messages[2].x1).toBe(outer.x);
        const declined = layoutSequence(checkout()).messages.find((m) => m.label === "declined")!;
        const api = layoutSequence(checkout()).activations.find((b) => b.participantId === "api")!;
        expect(declined.x2).toBe(api.x + 10);
    });
    it("is stable for the same data", () => {
        const data = checkout();
        expect(layoutSequence(data)).toEqual(layoutSequence(structuredClone(data)));
    });
    it("finds the gap and the lifeline under the pointer", () => {
        const data = createStarterSequence();
        const layout = layoutSequence(data);
        expect(stepGapAt(layout, 0)).toBe(0);
        expect(stepGapAt(layout, 9999)).toBe(4);
        expect(stepGapAt(layout, gapPosition(layout, 2) + 1)).toBe(2);
        expect(nearestColumn(layout, layout.columns[1].x + 5).id).toBe(data.participants[1].id);
        expect(insertSteps(data, 2, [{ ...data.steps[0], id: "new" }]).steps[2].id).toBe("new");
    });
    it("handles a sequence without steps", () => {
        const layout = layoutSequence(normalizeSequenceData({}));
        expect(layout.height).toBeGreaterThan(0);
        expect(stepGapAt(layout, 500)).toBe(0);
    });
});

describe("sequence spec", () => {
    it("round trips", () => {
        const out = exportSequenceSpec(checkout());
        expect(exportSequenceSpec(read(out)!)).toEqual(out);
        expect(out).toEqual(spec);
    });
    it("reports every problem at once", () => {
        const problems: string[] = [];
        const result = read(
            {
                participants: ["a", { id: "a" }, { id: "b", kind: "robot" }],
                messages: [
                    { from: "a", to: "c" },
                    { fragment: "loop", messages: [], else: [] },
                    { from: "a", to: "b", activate: true },
                    7,
                ],
            },
            problems,
        );
        expect(result).toBeUndefined();
        expect(problems).toHaveLength(6);
        expect(problems.join("\n")).toContain('uses the participant "c"');
    });
});
