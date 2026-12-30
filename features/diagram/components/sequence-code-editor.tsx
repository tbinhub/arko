"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import type { SequenceNode } from "@/features/diagram/nodes/sequence/sequence-node.factory";
import { fromMermaid, toMermaid } from "@/features/diagram/nodes/sequence/sequence-mermaid";
import {
    tokenizeMermaidLine,
    type MermaidTokenKind,
} from "@/features/diagram/nodes/sequence/sequence-mermaid-tokens";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";

const APPLY_DELAY = 500;
// Numbered rows kept free below the code
const SPARE_LINES = 5;
const blockStart = /^ *(alt|opt|loop|par|break|critical|box|rect)\b.*$/;
const INDENT = "  ";
const tokenColors: Record<MermaidTokenKind, string> = {
    keyword: "text-blue-700 dark:text-blue-300",
    arrow: "text-orange-700 dark:text-orange-300",
    comment: "text-muted-foreground",
    text: "text-blue-600 dark:text-blue-400",
    type: "text-red-800 dark:text-red-300",
    plain: "text-foreground",
};
// The painted text and the typed text must share every one of these
const textClassName = "px-2 py-2 font-mono text-[13px] leading-6 whitespace-pre [tab-size:2]";

// Edits go through the browser command so its own undo keeps working
function replaceSelection(text: string) {
    document.execCommand(text ? "insertText" : "delete", false, text);
}

// Characters between the start of the line and the caret
function columnOf(area: HTMLTextAreaElement) {
    const { value, selectionStart } = area;
    return selectionStart - value.slice(0, selectionStart).lastIndexOf("\n") - 1;
}

// Takes back the spaces up to the previous indent stop the way a Tab put them there
function stepBack(area: HTMLTextAreaElement) {
    const { value, selectionStart, selectionEnd } = area;
    if (selectionStart !== selectionEnd) return false;
    const column = columnOf(area);
    const stop = (Math.ceil(column / INDENT.length) - 1) * INDENT.length;
    const piece = value.slice(selectionStart - column + stop, selectionStart);
    const spaces = piece.length - piece.replace(/ +$/, "").length;
    // A single space is left to the browser
    if (spaces < 2) return false;
    area.setSelectionRange(selectionStart - spaces, selectionStart);
    replaceSelection("");
    return true;
}

function indent(area: HTMLTextAreaElement, outdent: boolean) {
    const { value, selectionStart, selectionEnd } = area;
    if (!outdent && !value.slice(selectionStart, selectionEnd).includes("\n")) {
        return replaceSelection(INDENT.slice(columnOf(area) % INDENT.length));
    }
    const start = value.lastIndexOf("\n", selectionStart - 1) + 1;
    const found = value.indexOf("\n", selectionEnd);
    const end = found < 0 ? value.length : found;
    const block = value.slice(start, end);
    const next = block
        .split("\n")
        .map((line) => (outdent ? line.replace(/^ {1,2}/, "") : INDENT + line))
        .join("\n");
    if (next === block) return;
    area.setSelectionRange(start, end);
    replaceSelection(next);
    if (selectionStart === selectionEnd) {
        const caret = Math.max(start, selectionStart + next.length - block.length);
        area.setSelectionRange(caret, caret);
    } else {
        area.setSelectionRange(start, start + next.length);
    }
}

// A new line keeps the indent and a new block also gets its end
function newLine(area: HTMLTextAreaElement) {
    const { value, selectionStart } = area;
    const before = value.slice(0, selectionStart);
    const line = before.slice(before.lastIndexOf("\n") + 1);
    const space = /^ */.exec(line)![0];
    const count = (pattern: RegExp) => value.match(pattern)?.length ?? 0;
    const opensBlock =
        blockStart.test(line) &&
        (value[selectionStart] ?? "\n") === "\n" &&
        count(new RegExp(blockStart, "gm")) > count(/^ *end *$/gm);
    if (!opensBlock) return replaceSelection(`\n${space}`);
    replaceSelection(`\n${space}${INDENT}\n${space}end`);
    const caret = selectionStart + 1 + space.length + INDENT.length;
    area.setSelectionRange(caret, caret);
}

/** The Mermaid code of a sequence, redrawing the diagram while it is typed. */
export function SequenceCodeEditor({ node }: { node: SequenceNode }) {
    const update = useDiagramStore((state) => state.updateSequenceNode);
    const selectPart = useDiagramStore((state) => state.selectSequencePart);
    const requested = useDiagramStore((state) => state.sequenceCodeNodeId === node.id);
    const openCode = useDiagramStore((state) => state.openSequenceCode);
    const cardRef = useRef<HTMLDivElement>(null);
    const areaRef = useRef<HTMLTextAreaElement>(null);
    const timer = useRef<number>(undefined);
    const [caretLine, setCaretLine] = useState(1);
    const { data } = node;
    const current = toMermaid(data);
    const [text, setText] = useState({ seen: current, draft: current });
    const result = fromMermaid(text.draft, data);
    // A change made elsewhere replaces the code unless the code already says the same
    if (text.seen !== current) {
        const same = result.ok && toMermaid(result.data) === current;
        setText({ seen: current, draft: same ? text.draft : current });
    }

    useEffect(() => () => window.clearTimeout(timer.current), []);

    // The toolbar button asks for the editor to be brought into view
    useEffect(() => {
        if (!requested) return;
        areaRef.current?.focus({ preventScroll: true });
        cardRef.current?.scrollIntoView({ block: "nearest" });
        openCode(null);
    }, [requested, openCode]);

    function apply(draft: string) {
        window.clearTimeout(timer.current);
        update(node.id, (latest) => {
            const read = fromMermaid(draft, latest);
            if (!read.ok || toMermaid(read.data) === toMermaid(latest)) return latest;
            selectPart(null);
            return read.data;
        });
    }

    function change(draft: string) {
        setText({ seen: text.seen, draft });
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => apply(draft), APPLY_DELAY);
    }

    function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        const area = event.currentTarget;
        if (event.nativeEvent.isComposing) return;
        // Escape leaves the editor since Tab is taken for indenting
        if (event.key === "Escape") return area.blur();
        if (data.locked || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === "Tab") {
            event.preventDefault();
            indent(area, event.shiftKey);
        } else if (event.key === "Enter") {
            event.preventDefault();
            newLine(area);
        } else if (event.key === "Backspace" && stepBack(area)) {
            event.preventDefault();
        }
    }

    const lines = text.draft.split("\n");
    const rows = [...lines, ...Array<string>(SPARE_LINES).fill("")];
    return (
        <div
            ref={cardRef}
            className="relative flex min-w-0 flex-col overflow-hidden rounded-lg bg-background"
        >
            <div className="group/code flex overflow-x-auto [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]">
                <div
                    aria-hidden="true"
                    className="sticky left-0 z-10 h-max min-h-full shrink-0 bg-background py-2 text-right font-mono text-[11px] leading-6 text-sky-700/70 select-none dark:text-sky-300/60"
                >
                    {rows.map((_, index) => (
                        <div
                            key={index}
                            className={cn(
                                "min-w-8 pr-1.5 pl-2",
                                caretLine === index + 1 &&
                                    "group-focus-within/code:text-foreground",
                                !result.ok &&
                                    result.line === index + 1 &&
                                    "text-destructive dark:text-red-400",
                            )}
                        >
                            {index + 1}
                        </div>
                    ))}
                </div>
                <div className="grid min-w-0 flex-1 grid-cols-[minmax(max-content,1fr)]">
                    <pre aria-hidden="true" className={cn("m-0 [grid-area:1/1]", textClassName)}>
                        {rows.map((line, index) => (
                            <div
                                key={index}
                                className={cn(
                                    "-mx-2 h-6 px-2",
                                    caretLine === index + 1 && "group-focus-within/code:bg-muted",
                                    !result.ok && result.line === index + 1 && "bg-destructive/10",
                                )}
                            >
                                {tokenizeMermaidLine(line).map((token, at) => (
                                    <span key={at} className={tokenColors[token.kind]}>
                                        {token.text}
                                    </span>
                                ))}
                            </div>
                        ))}
                    </pre>
                    <textarea
                        ref={areaRef}
                        aria-label="Mermaid code"
                        aria-invalid={!result.ok}
                        value={text.draft}
                        readOnly={data.locked}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoCorrect="off"
                        wrap="off"
                        className={cn(
                            "size-full resize-none overflow-hidden bg-transparent text-transparent caret-foreground outline-none [grid-area:1/1] selection:bg-primary/25 selection:text-transparent",
                            textClassName,
                        )}
                        onChange={(event) => change(event.currentTarget.value)}
                        onSelect={(event) => {
                            const { value, selectionStart } = event.currentTarget;
                            setCaretLine(value.slice(0, selectionStart).split("\n").length);
                        }}
                        onBlur={(event) => apply(event.currentTarget.value)}
                        onKeyDown={onKeyDown}
                        // The box around it does the scrolling so both layers stay together
                        onScroll={(event) => {
                            event.currentTarget.scrollTop = 0;
                            event.currentTarget.scrollLeft = 0;
                        }}
                    />
                </div>
            </div>
            {result.ok ? null : (
                <div className="absolute inset-x-2 bottom-3 z-20 flex items-center gap-2 rounded-lg bg-popover py-1.5 pr-1.5 pl-2.5 shadow-[0_2px_12px_rgb(0_0_0/0.12)] dark:bg-muted">
                    <CircleAlert className="size-4 shrink-0 text-destructive dark:text-red-400" />
                    <span role="alert" className="min-w-0 flex-1 truncate text-xs text-foreground">
                        Line {result.line}: {result.message}
                    </span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 shrink-0 text-xs"
                        onClick={() => setText({ seen: current, draft: current })}
                    >
                        Reset
                    </Button>
                </div>
            )}
        </div>
    );
}
