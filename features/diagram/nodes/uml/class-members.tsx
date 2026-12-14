import { nanoid } from "nanoid";
import { moveRow } from "../shared/move-row";
import { useState, type RefObject } from "react";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
    MEMBER_INPUT_MAX_LENGTH,
    classSections,
    formatMemberInput,
    getRows,
    parseMemberInput,
    setRows,
    type MemberKind,
    type SectionKey,
    type Member,
    type UmlClass,
} from "./class-model";
import { InlineRowInput, type InlineRowEnd } from "../shared/inline-row-input";
import { addLabels } from "./member-editor";
import { MemberGrip, type Drag } from "../shared/member-grip";
import { MemberRow } from "./member-row";

/** What each new row shows before anything is typed: the syntax it reads. */
const examples: Record<MemberKind, string> = {
    value: "PENDING",
    field: "- name: string",
    method: "+ save(): void",
};
/** Fields are private and operations public unless a symbol says otherwise. */
const defaultVisibility: Record<MemberKind, Member["visibility"]> = {
    value: "+",
    field: "-",
    method: "+",
};

export function ClassMembers({
    anchor,
    members,
    editable,
    onChange,
}: {
    anchor: RefObject<HTMLElement | null>;
    members: UmlClass;
    editable: boolean;
    onChange: (members: UmlClass) => void;
}) {
    // A row being edited inline; index "new" while a member is typed in at the end of a section.
    const [editing, setEditing] = useState<{
        section: SectionKey;
        index: number | "new";
    } | null>(null);
    // Remounts the new-member field after each added member, so it starts empty again.
    const [newRow, setNewRow] = useState(0);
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
                {!collapsed && edit?.index === "new" ? (
                    // The new row is typed where the section heading sits, so the frame keeps its size
                    // until the row is added.
                    <div className="flex h-8 items-center">
                        <InlineRowInput
                            key={newRow}
                            label={"New " + kind}
                            placeholder={examples[kind]}
                            maxLength={MEMBER_INPUT_MAX_LENGTH}
                            onEnd={(end: InlineRowEnd, value) => {
                                const next =
                                    end === "escape"
                                        ? null
                                        : parseMemberInput(value, kind, defaultVisibility[kind]);
                                if (next) update([...rows, { ...next, id: nanoid() }]);
                                // Enter or Tab on a typed member opens the next one, so a class
                                // can be filled in without reaching for the mouse.
                                if (next && (end === "enter" || end === "tab"))
                                    setNewRow((n) => n + 1);
                                else setEditing(null);
                            }}
                        />
                    </div>
                ) : (
                    <div className="flex h-8 items-center justify-between">
                        <span className="text-[11px] font-semibold tracking-wider uppercase opacity-65">
                            {collapsed ? `${label} (${rows.length})` : label}
                        </span>
                        {editable && (
                            <div className="nodrag nopan flex items-center gap-1.5">
                                {!collapsed && (
                                    <Tooltip>
                                        <TooltipTrigger
                                            render={
                                                <Button
                                                    data-node-export-exclude
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-xs"
                                                    aria-label={addLabels[kind]}
                                                    className="text-primary"
                                                    onClick={() =>
                                                        setEditing({ section: key, index: "new" })
                                                    }
                                                />
                                            }
                                        >
                                            <Plus />
                                        </TooltipTrigger>
                                        <TooltipContent side="top">
                                            {addLabels[kind]}, e.g.{" "}
                                            <span className="font-mono">{examples[kind]}</span>
                                        </TooltipContent>
                                    </Tooltip>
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
                )}
                {!collapsed &&
                    rows.map((member, index) => {
                        if (edit?.index === index) {
                            return (
                                <InlineRowInput
                                    key={key + "-input-" + index}
                                    label={"Inline " + kind}
                                    defaultValue={formatMemberInput(member, kind)}
                                    placeholder={examples[kind]}
                                    maxLength={MEMBER_INPUT_MAX_LENGTH}
                                    onEnd={(end, value) => {
                                        const next =
                                            end === "escape"
                                                ? null
                                                : parseMemberInput(value, kind, member.visibility);
                                        if (
                                            next &&
                                            formatMemberInput(next, kind) !==
                                                formatMemberInput(member, kind)
                                        ) {
                                            update(
                                                rows.map((row, i) =>
                                                    i === index ? { ...next, id: row.id } : row,
                                                ),
                                            );
                                        }
                                        if (end !== "tab" && end !== "back-tab") {
                                            setEditing(null);
                                            return;
                                        }
                                        const back = end === "back-tab";
                                        const target = index + (back ? -1 : 1);
                                        if (target >= 0 && target < rows.length) {
                                            setEditing({ section: key, index: target });
                                            return;
                                        }
                                        // Past the first or last row, Tab moves on to the next section.
                                        const adjacent =
                                            active[active.indexOf(key) + (back ? -1 : 1)];
                                        setEditing(
                                            adjacent
                                                ? {
                                                      section: adjacent,
                                                      index: back
                                                          ? (members[adjacent]?.length ?? 1) - 1
                                                          : 0,
                                                  }
                                                : null,
                                        );
                                    }}
                                />
                            );
                        }

                        return (
                            <MemberRow
                                anchor={anchor}
                                key={member.id ?? index}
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
                                    update(
                                        rows.map((row, i) =>
                                            i === index ? { ...next, id: row.id } : row,
                                        ),
                                    )
                                }
                                onRemove={() => update(rows.filter((_, i) => i !== index))}
                            />
                        );
                    })}
            </section>
        );
    });
}
