import { moveRow } from "../shared/move-row";
import { describe, it, expect } from "vitest";
import {
    classStereotype,
    formatMemberInput,
    parseMemberInput,
    classWidth,
    classHeight,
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

    it("reads a member typed on one line, with its visibility and keywords", () => {
        expect(parseMemberInput("- static count: int", "field", "+")).toEqual({
            visibility: "-",
            static: true,
            signature: "count: int",
        });
        expect(parseMemberInput("#abstract area(): number", "method", "+")).toEqual({
            visibility: "#",
            abstract: true,
            signature: "area(): number",
        });
        // without a symbol the default visibility holds; a field cannot be abstract
        expect(parseMemberInput("abstract: boolean", "field", "-")).toEqual({
            visibility: "-",
            signature: "abstract: boolean",
        });
        expect(parseMemberInput("+ static", "field", "-")).toEqual({
            visibility: "+",
            signature: "static",
        });
        expect(parseMemberInput("  ", "method", "+")).toBeNull();
        expect(parseMemberInput("- ACTIVE", "value", "+")).toEqual({
            visibility: "+",
            signature: "- ACTIVE",
        });
    });

    it("writes a member back in the form it is read", () => {
        const member = {
            visibility: "+",
            static: true,
            abstract: true,
            signature: "of(): T",
        } as const;
        expect(formatMemberInput(member, "method")).toBe("+ static abstract of(): T");
        expect(parseMemberInput(formatMemberInput(member, "method"), "method", "-")).toEqual(
            member,
        );
        expect(formatMemberInput({ visibility: "+", signature: "PAID" }, "value")).toBe("PAID");
    });

    it("names interfaces and enumerations in guillemets and leaves abstract classes to italics", () => {
        expect(classStereotype("interface")).toBe("«interface»");
        expect(classStereotype("enumeration")).toBe("«enumeration»");
        expect(classStereotype("abstract")).toBeNull();
        expect(classStereotype(undefined)).toBeNull();
        expect(classHeight({ kind: "abstract", fields: [], methods: [] })).toBe(
            classHeight({ fields: [], methods: [] }),
        );
    });
});
