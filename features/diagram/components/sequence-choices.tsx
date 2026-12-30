import {
    CircleQuestionMark,
    Equal,
    OctagonX,
    PersonStanding,
    Repeat,
    Split,
    TriangleAlert,
} from "lucide-react";
import {
    fragmentKinds,
    messageKinds,
    participantShapes,
    type FragmentKind,
    type MessageKind,
    type ParticipantShape,
} from "@/features/diagram/nodes/sequence/sequence-model";
import { ShapeGlyph } from "@/features/diagram/nodes/shape/shape-glyph";
import { capitalize } from "./tooltip-toggle";

// A small picture of the line each message type draws
export function MessageGlyph({ kind, className }: { kind: MessageKind; className?: string }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinejoin="round"
            strokeLinecap="round"
            className={className}
        >
            <path d="M3 12h13" strokeDasharray={kind === "reply" ? "3 3.5" : undefined} />
            {kind === "sync" ? (
                <path d="M14 7.5 21 12l-7 4.5z" fill="currentColor" />
            ) : (
                <path d="M14.5 7 21 12l-6.5 5" />
            )}
        </svg>
    );
}

const fragmentIcons: Record<FragmentKind, typeof Split> = {
    alt: Split,
    opt: CircleQuestionMark,
    loop: Repeat,
    par: Equal,
    break: OctagonX,
    critical: TriangleAlert,
};

export function FragmentGlyph({ kind, className }: { kind: FragmentKind; className?: string }) {
    const Icon = fragmentIcons[kind];
    return <Icon aria-hidden="true" strokeWidth={1.8} className={className} />;
}

export const messageOptions = messageKinds.map((kind) => ({
    value: kind,
    label: capitalize(kind),
    icon: <MessageGlyph kind={kind} className="size-5" />,
}));

export const fragmentOptions = fragmentKinds.map((kind) => ({
    value: kind,
    label: capitalize(kind),
    icon: <FragmentGlyph kind={kind} className="size-5" />,
}));

const shapeLabels: Record<ParticipantShape, string> = {
    rectangle: "Box",
    actor: "Actor",
    database: "Database",
    queue: "Queue",
};

export const shapeOptions = participantShapes.map((shape) => ({
    value: shape,
    label: shapeLabels[shape],
    icon:
        shape === "actor" ? (
            <PersonStanding aria-hidden="true" strokeWidth={1.8} className="size-5" />
        ) : (
            <ShapeGlyph kind={shape} className="size-5" />
        ),
}));
