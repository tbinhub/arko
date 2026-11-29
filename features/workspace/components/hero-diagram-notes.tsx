"use client";

import { useEffect, useRef } from "react";
import { Boxes, Braces, GitBranch } from "lucide-react";
import {
    motion,
    useMotionValue,
    useReducedMotion,
    useSpring,
    useTransform,
    type MotionValue,
} from "motion/react";

const springTransition = {
    stiffness: 180,
    damping: 26,
    mass: 0.5,
} as const;

const clampPointerOffset = (value: number) => Math.max(-1, Math.min(1, value * 2)) * 10;

const notes = [
    {
        label: "API",
        icon: Braces,
        slot: "arko-hero-note-slot--left",
        color: "text-primary",
        rotation: "-6deg",
        depth: 1.4,
    },
    {
        label: "Flow",
        icon: GitBranch,
        slot: "arko-hero-note-slot--center",
        color: "text-foreground",
        rotation: "3deg",
        depth: 0.8,
    },
    {
        label: "Services",
        icon: Boxes,
        slot: "arko-hero-note-slot--right",
        color: "text-chart-2",
        rotation: "7deg",
        depth: 1.1,
    },
] as const;

type DiagramNoteProps = {
    note: (typeof notes)[number];
    pointerX: MotionValue<number>;
    pointerY: MotionValue<number>;
};

function DiagramNote({ note, pointerX, pointerY }: DiagramNoteProps) {
    const x = useTransform(pointerX, (value) => value * note.depth);
    const y = useTransform(pointerY, (value) => value * note.depth);
    const { label, icon: Icon, slot, color, rotation } = note;

    return (
        <div className={`arko-hero-note-slot ${slot}`}>
            <motion.div className="arko-hero-note-motion" style={{ x, y }}>
                <div
                    className="arko-hero-note"
                    style={{ "--arko-note-rotation": rotation } as React.CSSProperties}
                >
                    <span className="arko-hero-note-label">{label}</span>
                    <span className="arko-hero-note-handle arko-hero-note-handle--top-left" />
                    <span className="arko-hero-note-handle arko-hero-note-handle--top-right" />
                    <span className="arko-hero-note-handle arko-hero-note-handle--bottom-left" />
                    <span className="arko-hero-note-handle arko-hero-note-handle--bottom-right" />
                    <Icon className={`size-7 sm:size-8 ${color}`} strokeWidth={1.75} />
                </div>
            </motion.div>
        </div>
    );
}

export function HeroDiagramNotes() {
    const stageRef = useRef<HTMLDivElement>(null);
    const shouldReduceMotion = useReducedMotion();
    const pointerX = useMotionValue(0);
    const pointerY = useMotionValue(0);
    const smoothX = useSpring(pointerX, springTransition);
    const smoothY = useSpring(pointerY, springTransition);

    useEffect(() => {
        const stage = stageRef.current;

        if (!stage || shouldReduceMotion || !window.matchMedia("(pointer: fine)").matches) {
            pointerX.set(0);
            pointerY.set(0);
            return;
        }

        let bounds = stage.getBoundingClientRect();

        function updateBounds() {
            bounds = stage!.getBoundingClientRect();
        }

        function updatePosition(event: PointerEvent) {
            const x = (event.clientX - (bounds.left + bounds.width / 2)) / window.innerWidth;
            const y = (event.clientY - (bounds.top + bounds.height / 2)) / window.innerHeight;

            pointerX.set(clampPointerOffset(x));
            pointerY.set(clampPointerOffset(y));
        }

        const resizeObserver = new ResizeObserver(updateBounds);
        resizeObserver.observe(stage);
        window.addEventListener("pointermove", updatePosition, { passive: true });
        window.addEventListener("resize", updateBounds, { passive: true });
        window.addEventListener("scroll", updateBounds, { passive: true, capture: true });

        return () => {
            resizeObserver.disconnect();
            window.removeEventListener("pointermove", updatePosition);
            window.removeEventListener("resize", updateBounds);
            window.removeEventListener("scroll", updateBounds, true);
        };
    }, [pointerX, pointerY, shouldReduceMotion]);

    return (
        <div ref={stageRef} aria-hidden="true" className="arko-hero-notes">
            {notes.map((note) => (
                <DiagramNote key={note.label} note={note} pointerX={smoothX} pointerY={smoothY} />
            ))}
        </div>
    );
}
