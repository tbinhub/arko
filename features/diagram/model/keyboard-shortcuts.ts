export type EditorKeyboardCommand = "undo" | "redo" | "duplicate" | "delete" | "select-all";

type KeyboardCommandEvent = Pick<
    KeyboardEvent,
    "altKey" | "ctrlKey" | "key" | "metaKey" | "shiftKey"
>;

export function resolveEditorKeyboardCommand(
    event: KeyboardCommandEvent,
): EditorKeyboardCommand | null {
    const modifier = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (modifier && !event.altKey && key === "z") {
        return event.shiftKey ? "redo" : "undo";
    }
    if (modifier && !event.altKey && key === "y") return "redo";
    if (modifier && !event.altKey && key === "d") return "duplicate";
    if (modifier && !event.altKey && key === "a") return "select-all";
    if (!modifier && !event.altKey && (event.key === "Delete" || event.key === "Backspace")) {
        return "delete";
    }

    return null;
}
