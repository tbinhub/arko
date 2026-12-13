import type { ReactNode } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "cn";
import { formatMemberInput, type Member, type MemberKind } from "./class-model";
import { MemberEditor } from "./member-editor";
export function MemberRow({
    member,
    kind,
    editable,
    targeted,
    grip,
    onEdit,
    onSave,
    onRemove,
}: {
    member: Member;
    kind: MemberKind;
    editable: boolean;
    targeted: boolean;
    grip: ReactNode;
    onEdit: () => void;
    onSave: (member: Member) => void;
    onRemove: () => void;
}) {
    // The full line, keywords written out, for tooltips and screen readers.
    const signature = formatMemberInput(member, kind);
    // UML underlines static members and sets abstract operations in italics.
    const content = (
        <>
            {kind !== "value" && (
                <span className="w-4 shrink-0 text-center opacity-65">{member.visibility}</span>
            )}
            <span
                data-member-static={member.static || undefined}
                data-member-abstract={member.abstract || undefined}
                className={cn(
                    "truncate",
                    member.static && "underline underline-offset-2",
                    member.abstract && "italic",
                )}
            >
                {member.signature}
            </span>
        </>
    );
    const rowClass = "flex h-7 w-full items-center gap-2 pr-16 font-mono text-xs";
    return editable ? (
        <div
            className={
                "nodrag nopan group/row relative flex h-7 items-center rounded-md hover:bg-current/5 " +
                (targeted ? "bg-primary/10 ring-1 ring-primary/40" : "")
            }
        >
            {grip}
            <Tooltip>
                <TooltipTrigger
                    delay={500}
                    render={
                        <Button
                            variant="ghost"
                            className={
                                rowClass +
                                " min-w-0 justify-start border-0 pl-0 font-normal active:not-aria-[haspopup]:translate-y-0"
                            }
                            onDoubleClick={(event) => {
                                event.stopPropagation();
                                onEdit();
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") onEdit();
                            }}
                        >
                            {content}
                        </Button>
                    }
                />
                <TooltipContent className="font-mono wrap-anywhere">{signature}</TooltipContent>
            </Tooltip>
            <MemberEditor
                kind={kind}
                member={member}
                trigger={
                    <Button
                        variant="ghost"
                        data-node-export-exclude
                        size="icon-xs"
                        aria-label={"Edit " + kind + " " + member.signature}
                        className="absolute right-6 opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
                    >
                        <Pencil />
                    </Button>
                }
                onSave={onSave}
                onRemove={onRemove}
            />
            <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                data-node-export-exclude
                aria-label={"Delete " + kind + " " + member.signature}
                className="absolute right-0 opacity-0 group-hover/row:opacity-100 hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100"
                onClick={(event) => {
                    event.stopPropagation();
                    onRemove();
                }}
            >
                <Trash2 />
            </Button>
        </div>
    ) : (
        <div title={signature} className={rowClass}>
            {content}
        </div>
    );
}
