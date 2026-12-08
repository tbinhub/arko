export type EditorKeyboardCommand =
    | "undo"
    | "redo"
    | "duplicate"
    | "delete"
    | "select-all"
    | "bring-forward"
    | "send-backward"
    | "bring-to-front"
    | "send-to-back"
    | "toggle-lock"
    | "group"
    | "ungroup";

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
    if (modifier && !event.shiftKey && !event.altKey && key === "g") return "group";
    if (modifier && event.shiftKey && !event.altKey && key === "g") return "ungroup";
    if (modifier && event.shiftKey && !event.altKey && key === "l") return "toggle-lock";
    if (modifier && !event.altKey && (key === "]" || key === "}")) {
        return event.shiftKey ? "bring-to-front" : "bring-forward";
    }
    if (modifier && !event.altKey && (key === "[" || key === "{")) {
        return event.shiftKey ? "send-to-back" : "send-backward";
    }
    if (!modifier && !event.altKey && (event.key === "Delete" || event.key === "Backspace")) {
        return "delete";
    }

    return null;
}
