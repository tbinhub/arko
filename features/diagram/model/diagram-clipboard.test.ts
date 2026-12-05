import { describe, expect, it } from "vitest";
import { createComponentNode } from "@/features/diagram/nodes/component/component-node.factory";
import { parseDiagramSelection, serializeDiagramSelection } from "./diagram-clipboard";

describe("diagram clipboard", () => {
    it("round-trips an Arko diagram selection", () => {
        const selection = {
            nodes: [createComponentNode({ x: 80, y: 96 })],
            edges: [],
        };

        expect(parseDiagramSelection(serializeDiagramSelection(selection))).toEqual(selection);
    });

    it("rejects unrelated or malformed clipboard content", () => {
        expect(parseDiagramSelection("plain text")).toBeNull();
        expect(parseDiagramSelection('{"kind":"arko-diagram-selection","version":1}')).toBeNull();
    });
});
