"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, type MotionValue } from "motion/react";

const SETTLE = { duration: 0.4, ease: [0.22, 1, 0.36, 1] } as const;

/** Follows the clip while active and glides to full or empty when the step changes. */
export function StepProgress({
    state,
    progress,
}: {
    state: "done" | "active" | "ahead";
    progress: MotionValue<number>;
}) {
    const scaleX = useMotionValue(state === "done" ? 1 : 0);

    useEffect(() => {
        if (state !== "active") {
            const settle = animate(scaleX, state === "done" ? 1 : 0, SETTLE);
            return () => settle.stop();
        }
        // Closing a part of the distance on each frame hides every jump of the clock
        let last = performance.now();
        let frame = requestAnimationFrame(function follow(now) {
            const passed = Math.max(0, now - last);
            last = now;
            const distance = progress.get() - scaleX.get();
            scaleX.set(scaleX.get() + distance * (1 - Math.exp(-passed / 70)));
            frame = requestAnimationFrame(follow);
        });
        return () => cancelAnimationFrame(frame);
    }, [state, progress, scaleX]);

    return (
        <span className="block h-1 overflow-hidden rounded-full bg-muted-foreground/20">
            <motion.span
                data-onboarding="progress"
                className="block size-full origin-left rounded-full bg-primary will-change-transform"
                style={{ scaleX }}
            />
        </span>
    );
}
