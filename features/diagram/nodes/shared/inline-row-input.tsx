import { cn } from "cn";
import { Input } from "@/components/ui/input";

/** How an inline row edit ended. */
export type InlineRowEnd = "enter" | "tab" | "back-tab" | "escape" | "blur";

/**
 * A one-line editor for a class member or a table column, typed in place on the node. Enter, Tab
 * and Shift+Tab finish with the value, Escape drops it, and leaving the field keeps it. Shift+Enter
 * does nothing, so a stray line break never ends up in a row.
 */
export function InlineRowInput({
    label,
    defaultValue = "",
    placeholder,
    maxLength,
    className,
    onEnd,
}: {
    label: string;
    defaultValue?: string;
    placeholder?: string;
    maxLength: number;
    className?: string;
    onEnd: (end: InlineRowEnd, value: string) => void;
}) {
    return (
        <Input
            autoFocus
            aria-label={label}
            defaultValue={defaultValue}
            placeholder={placeholder}
            className={cn("nodrag nopan h-7 font-mono text-xs", className)}
            maxLength={maxLength}
            onFocus={(event) => event.currentTarget.select()}
            onBlur={(event) => {
                if (event.currentTarget.dataset.handled) return;
                onEnd("blur", event.currentTarget.value);
            }}
            onKeyDown={(event) => {
                if (
                    event.nativeEvent.isComposing ||
                    !["Enter", "Escape", "Tab"].includes(event.key)
                ) {
                    return;
                }
                event.preventDefault();
                event.stopPropagation();
                if (event.key === "Enter" && event.shiftKey) return;
                const input = event.currentTarget;
                input.dataset.handled = "true";
                onEnd(
                    event.key === "Escape"
                        ? "escape"
                        : event.key === "Enter"
                          ? "enter"
                          : event.shiftKey
                            ? "back-tab"
                            : "tab",
                    input.value,
                );
            }}
        />
    );
}
