"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
    ARKO_DIAGRAM_CLIPBOARD_TYPE,
    parseDiagramSelection,
    serializeDiagramSelection,
} from "@/features/diagram/model/diagram-clipboard";
import { resolveEditorKeyboardCommand } from "@/features/diagram/model/keyboard-shortcuts";
import type { DiagramSelectionSnapshot } from "@/features/diagram/store/diagram-store";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";

function isEditableTarget(target: EventTarget | null): boolean {
    return (
        target instanceof Element &&
        target.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]') !==
            null
    );
}

export function EditorKeyboardShortcuts({ children }: { children: ReactNode }) {
    const clipboard = useRef<DiagramSelectionSnapshot | null>(null);
    const pasteCount = useRef(0);
    const undo = useDiagramStore((state) => state.undo);
    const redo = useDiagramStore((state) => state.redo);
    const duplicateSelection = useDiagramStore((state) => state.duplicateSelection);
    const getSelectionSnapshot = useDiagramStore((state) => state.getSelectionSnapshot);
    const pasteSelection = useDiagramStore((state) => state.pasteSelection);
    const deleteSelection = useDiagramStore((state) => state.deleteSelection);
    const selectAll = useDiagramStore((state) => state.selectAll);

    useEffect(() => {
        function writeSelection(event: ClipboardEvent): boolean {
            const snapshot = getSelectionSnapshot();
            if (!snapshot || !event.clipboardData) return false;

            const serialized = serializeDiagramSelection(snapshot);
            event.clipboardData.setData(ARKO_DIAGRAM_CLIPBOARD_TYPE, serialized);
            event.clipboardData.setData("text/plain", serialized);
            clipboard.current = snapshot;
            pasteCount.current = 0;
            return true;
        }

        function onCopy(event: ClipboardEvent) {
            if (isEditableTarget(event.target) || !writeSelection(event)) return;
            event.preventDefault();
        }

        function onCut(event: ClipboardEvent) {
            if (isEditableTarget(event.target) || !writeSelection(event)) return;
            event.preventDefault();
            deleteSelection();
        }

        function onPaste(event: ClipboardEvent) {
            if (isEditableTarget(event.target)) return;

            const serialized =
                event.clipboardData?.getData(ARKO_DIAGRAM_CLIPBOARD_TYPE) ||
                event.clipboardData?.getData("text/plain") ||
                "";
            const snapshot = serialized ? parseDiagramSelection(serialized) : clipboard.current;
            if (!snapshot) return;

            event.preventDefault();
            pasteCount.current += 1;
            const distance = pasteCount.current * 32;
            pasteSelection(snapshot, { x: distance, y: distance });
        }

        function onKeyDown(event: KeyboardEvent) {
            if (isEditableTarget(event.target)) return;

            const command = resolveEditorKeyboardCommand(event);
            if (!command) return;

            event.preventDefault();
            if (command === "undo") undo();
            if (command === "redo") redo();
            if (command === "duplicate") duplicateSelection();
            if (command === "delete") deleteSelection();
            if (command === "select-all") selectAll();
        }

        window.addEventListener("copy", onCopy);
        window.addEventListener("cut", onCut);
        window.addEventListener("paste", onPaste);
        window.addEventListener("keydown", onKeyDown);
        return () => {
            window.removeEventListener("copy", onCopy);
            window.removeEventListener("cut", onCut);
            window.removeEventListener("paste", onPaste);
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [
        deleteSelection,
        duplicateSelection,
        getSelectionSnapshot,
        pasteSelection,
        redo,
        selectAll,
        undo,
    ]);

    return children;
}
