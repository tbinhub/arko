import { describe, it, expect } from "vitest";
import {
    classWidth,
    classHeight,
    moveRow,
    getRows,
    setRows,
    umlClassSchema,
    type UmlClass,
} from "./class-model";
import { createComponentNode, normalizeComponentNode } from "../component/component-node.factory";
import { getUpdatedComponentHeight } from "../component/component-node-sizing";

const data: UmlClass = {
    kind: "enumeration",
    values: ["OPEN", "CLOSED"],
    fields: [{ visibility: "-", signature: "id: number" }],
    methods: [{ visibility: "+", signature: "save()" }],
};
describe("UML class", () => {
    it("keeps old classes compatible and sizes only visible rows", () => {
        expect(classHeight(umlClassSchema.parse({ fields: [], methods: [] }))).toBe(136);
        expect(classHeight(data)).toBe(309);
        expect(classHeight({ ...data, collapsedSections: { values: true, fields: true } })).toBe(
            225,
        );
        expect(classHeight({ ...data, collapsedFromHeight: 309 })).toBe(74);
        expect(classHeight({ ...data, kind: "class" })).toBe(192);
    });
    it("limits width and ignores hidden values", () => {
        const long = { ...data, values: ["A".repeat(160)] };
        expect(classWidth(long)).toBe(640);
        expect(classWidth({ ...long, collapsedSections: { values: true } })).toBe(280);
    });
    it("moves values without mutating fields or the original order", () => {
        const rows = getRows(data, "values");
        const next = setRows(data, "values", moveRow(rows, 0, 1));
        expect(next.values).toEqual(["CLOSED", "OPEN"]);
        expect(next.fields).toBe(data.fields);
        expect(data.values).toEqual(["OPEN", "CLOSED"]);
        expect(moveRow(rows, 0, -1)).toBe(rows);
    });
    it("restores a manually resized class and persists folded sections", () => {
        const umlClass = { ...data, collapsedSections: { methods: true } };
        const node = createComponentNode({ x: 0, y: 0 }, { umlClass, layout: "vertical" });
        const collapsed = { ...node.data, umlClass: { ...umlClass, collapsedFromHeight: 400 } };
        expect(getUpdatedComponentHeight(node, collapsed)).toBe(74);
        expect(getUpdatedComponentHeight({ ...node, data: collapsed, height: 74 }, node.data)).toBe(
            400,
        );
        expect(
            normalizeComponentNode({ ...node, data: collapsed, height: 74 })?.data.umlClass,
        ).toEqual(collapsed.umlClass);
    });
});
