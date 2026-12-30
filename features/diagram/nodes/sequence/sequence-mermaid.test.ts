import { describe, expect, it } from "vitest";
import { fromMermaid, toMermaid } from "./sequence-mermaid";
import { tokenizeMermaidLine } from "./sequence-mermaid-tokens";
import { createStarterSequence, nextStep, removeSteps, wrapSteps } from "./sequence-model";

const read = (code: string, previous = createStarterSequence()) => {
    const result = fromMermaid(code, previous);
    if (!result.ok) throw new Error(`${result.line} ${result.message}`);
    return result.data;
};

describe("sequence mermaid", () => {
    it("reads back what it wrote", () => {
        const starter = createStarterSequence();
        const wrapped = wrapSteps(starter, starter.steps[1].id, starter.steps[2].id, "alt");
        const data = { ...wrapped, preset: "blue" as const, numbered: true };
        const code = toMermaid(data);
        expect(toMermaid(read(code, data))).toBe(code);
    });

    it("keeps the icon and the color of a participant with the same name", () => {
        const previous = createStarterSequence();
        previous.participants[1].preset = "red";
        const data = read("sequenceDiagram\n  participant W as Web App\n  W->>W: again", previous);
        expect(data.participants[0]).toMatchObject({
            id: previous.participants[1].id,
            icon: "globe",
            preset: "red",
        });
    });

    it("reads shapes, sections, notes and escaped text", () => {
        const data = read(`sequenceDiagram
            actor U as User
            participant DB@{ "type": "database" } as Orders
            par first
                U-)DB: a#59;b
            and second
                Note over U,DB: two<br/>lines
            end`);
        expect(data.participants.map((item) => item.shape)).toEqual(["actor", "database"]);
        expect(data.steps.map((step) => step.type)).toEqual([
            "open",
            "message",
            "else",
            "note",
            "close",
        ]);
        expect(data.steps[1]).toMatchObject({ kind: "async", label: "a;b" });
        expect(data.steps[3]).toMatchObject({ text: "two\nlines" });
    });

    it("says which line is wrong", () => {
        const starter = createStarterSequence();
        expect(fromMermaid("flowchart LR", starter)).toMatchObject({ ok: false, line: 1 });
        expect(fromMermaid("sequenceDiagram\nhello", starter)).toMatchObject({ line: 2 });
        expect(fromMermaid("sequenceDiagram\nA->>B: x\nend", starter)).toMatchObject({ line: 3 });
        expect(fromMermaid("sequenceDiagram\nloop x\nA->>B: y", starter)).toMatchObject({
            ok: false,
        });
    });
});

describe("sequence editing helpers", () => {
    it("continues the flow from the picked part", () => {
        const data = createStarterSequence();
        const [user, app, api] = data.participants.map((item) => item.id);
        const after = nextStep(data, "message", { id: data.steps[0].id });
        expect(after).toMatchObject({ index: 1, step: { from: app, to: api } });
        expect(nextStep(data, "message", { id: api }).step).toMatchObject({ from: api, to: app });
        expect(nextStep(data, "note", { id: data.steps[0].id }).step).toMatchObject({
            over: [user, app],
        });
    });

    it("removes a run of steps without cutting a fragment", () => {
        const starter = createStarterSequence();
        const data = wrapSteps(starter, starter.steps[1].id, starter.steps[2].id, "opt");
        const left = removeSteps(data, data.steps[0].id, data.steps[2].id);
        expect(left.steps).toEqual([starter.steps[3]]);
    });
});

describe("mermaid colors", () => {
    it("splits a line into pieces that join back", () => {
        const lines = [
            '    participant DB@{ "type": "database" } as Orders',
            "    A-->>B: end of loop",
            "    alt is valid",
            "    %% palette blue",
        ];
        for (const line of lines) {
            expect(
                tokenizeMermaidLine(line)
                    .map((token) => token.text)
                    .join(""),
            ).toBe(line);
        }
        expect(tokenizeMermaidLine(lines[1]).map((token) => token.kind)).toEqual([
            "plain",
            "arrow",
            "plain",
            "text",
        ]);
    });
});
