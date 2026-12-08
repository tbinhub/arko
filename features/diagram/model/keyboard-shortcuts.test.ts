import { describe, expect, it } from "vitest";
import { resolveEditorKeyboardCommand } from "./keyboard-shortcuts";

function keyEvent(
    key: string,
    overrides: Partial<Parameters<typeof resolveEditorKeyboardCommand>[0]> = {},
) {
    return {
        key,
        ctrlKey: false,
        metaKey: false,
        shiftKey: false,
        altKey: false,
        ...overrides,
    };
}

describe("editor keyboard shortcuts", () => {
    it.each([
        [keyEvent("z", { ctrlKey: true }), "undo"],
        [keyEvent("z", { metaKey: true }), "undo"],
        [keyEvent("z", { ctrlKey: true, shiftKey: true }), "redo"],
        [keyEvent("y", { ctrlKey: true }), "redo"],
        [keyEvent("d", { ctrlKey: true }), "duplicate"],
        [keyEvent("a", { ctrlKey: true }), "select-all"],
        [keyEvent("g", { ctrlKey: true }), "group"],
        [keyEvent("g", { ctrlKey: true, shiftKey: true }), "ungroup"],
        [keyEvent("]", { ctrlKey: true }), "bring-forward"],
        [keyEvent("[", { ctrlKey: true }), "send-backward"],
        [keyEvent("}", { ctrlKey: true, shiftKey: true }), "bring-to-front"],
        [keyEvent("{", { ctrlKey: true, shiftKey: true }), "send-to-back"],
        [keyEvent("l", { ctrlKey: true, shiftKey: true }), "toggle-lock"],
        [keyEvent("Delete"), "delete"],
        [keyEvent("Backspace"), "delete"],
    ] as const)("resolves %o as %s", (event, command) => {
        expect(resolveEditorKeyboardCommand(event)).toBe(command);
    });

    it("leaves unrelated and modified shortcuts untouched", () => {
        expect(resolveEditorKeyboardCommand(keyEvent("c", { ctrlKey: true }))).toBeNull();
        expect(
            resolveEditorKeyboardCommand(keyEvent("d", { ctrlKey: true, altKey: true })),
        ).toBeNull();
    });
});
