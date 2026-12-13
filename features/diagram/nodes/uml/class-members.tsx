import { useState } from "react";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    classSections,
    getRows,
    setRows,
    moveRow,
    type SectionKey,
    type Member,
    type UmlClass,
} from "./class-model";
import { MemberEditor, addLabels } from "./member-editor";
import { MemberGrip, type Drag } from "./member-grip";
import { MemberRow } from "./member-row";

export function ClassMembers({
    members,
    editable,
    onChange,
}: {
    members: UmlClass;
    editable: boolean;
    onChange: (members: UmlClass) => void;
}) {
    const [editing, setEditing] = useState<{
        section: SectionKey;
        index: number;
    } | null>(null);
    const [drag, setDrag] = useState<Drag | null>(null);
    const sections = classSections(members);
    const active = sections
        .filter(({ key }) => !members.collapsedSections?.[key] && members[key]?.length)
        .map(({ key }) => key);
    return sections.map(({ key, kind, label }) => {
        const collapsed = !!members.collapsedSections?.[key];
        const rows = getRows(members, key);
        const update = (next: Member[]) => onChange(setRows(members, key, next));
        const move = (from: number, to: number) => {
            const next = moveRow(rows, from, to);
            if (next !== rows) update(next);
        };
        const edit = editable && editing?.section === key ? editing : null;
        const Chevron = collapsed ? ChevronRight : ChevronDown;
        return (
            <section key={key} className="grow border-t border-current/15 px-3 py-1 select-none">
                <div className="flex h-8 items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-wider uppercase opacity-65">
                        {collapsed ? `${label} (${rows.length})` : label}
                    </span>
                    {editable && (
                        <div className="nodrag nopan flex items-center gap-1.5">
                            {!collapsed && (
                                <MemberEditor
                                    kind={kind}
                                    trigger={
                                        <Button
                                            data-node-export-exclude
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            aria-label={addLabels[kind]}
                                            className="text-primary"
                                        >
                                            <Plus />
                                        </Button>
                                    }
                                    onSave={(next) => update([...rows, next])}
                                />
                            )}
                            <Button
                                data-node-export-exclude
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label={(collapsed ? "Expand " : "Collapse ") + label}
                                aria-expanded={!collapsed}
                                className="aria-expanded:bg-transparent! aria-expanded:hover:bg-muted!"
                                onClick={() =>
                                    onChange({
                                        ...members,
                                        collapsedSections: {
                                            ...members.collapsedSections,
                                            [key]: !collapsed,
                                        },
                                    })
                                }
                            >
                                <Chevron />
                            </Button>
                        </div>
                    )}
                </div>
                {!collapsed &&
                    rows.map((member, index) => {
                        if (edit?.index === index) {
                            const commit = (value: string) => {
                                const signature = value.trim();
                                if (signature && signature !== member.signature) {
                                    const next = rows.slice();
                                    next[index] = { ...member, signature };
                                    update(next);
                                }
                            };
                            return (
                                <Input
                                    key={key + "-input-" + index}
                                    autoFocus
                                    aria-label={"Inline " + kind}
                                    defaultValue={member.signature}
                                    className="nodrag nopan h-7 font-mono text-xs"
                                    maxLength={160}
                                    onFocus={(event) => event.currentTarget.select()}
                                    onBlur={(event) => {
                                        if (event.currentTarget.dataset.handled) return;
                                        commit(event.currentTarget.value);
                                        setEditing(null);
                                    }}
                                    onKeyDown={(event) => {
                                        if (
                                            event.nativeEvent.isComposing ||
                                            !["Enter", "Escape", "Tab"].includes(event.key)
                                        )
                                            return;
                                        event.preventDefault();
                                        event.stopPropagation();
                                        if (event.key === "Enter" && event.shiftKey) return;
                                        const input = event.currentTarget;
                                        input.dataset.handled = "true";
                                        if (event.key === "Escape") {
                                            setEditing(null);
                                            return;
                                        }
                                        commit(input.value);
                                        if (event.key === "Tab") {
                                            const next = index + (event.shiftKey ? -1 : 1);
                                            if (next >= 0 && next < rows.length)
                                                setEditing({ section: key, index: next });
                                            else {
                                                const adjacent = event.shiftKey
                                                    ? active[active.indexOf(key) - 1]
                                                    : active[active.indexOf(key) + 1];
                                                setEditing(
                                                    adjacent
                                                        ? {
                                                              section: adjacent,
                                                              index: event.shiftKey
                                                                  ? (members[adjacent]?.length ??
                                                                        1) - 1
                                                                  : 0,
                                                          }
                                                        : null,
                                                );
                                            }
                                        } else setEditing(null);
                                    }}
                                />
                            );
                        }

                        return (
                            <MemberRow
                                key={index}
                                member={member}
                                kind={kind}
                                editable={editable}
                                targeted={drag?.section === key && drag.to === index}
                                grip={
                                    <MemberGrip
                                        label={"Move " + kind + " " + member.signature}
                                        section={key}
                                        index={index}
                                        count={rows.length}
                                        drag={drag}
                                        setDrag={setDrag}
                                        move={move}
                                    />
                                }
                                onEdit={() => setEditing({ section: key, index })}
                                onSave={(next) =>
                                    update(rows.map((row, i) => (i === index ? next : row)))
                                }
                                onRemove={() => update(rows.filter((_, i) => i !== index))}
                            />
                        );
                    })}
            </section>
        );
    });
}
