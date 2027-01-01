"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/** Lets the words of one step leave before the words of the next step come in. */
export function StepText({ id, children }: { id: string; children: ReactNode }) {
    const reduceMotion = useReducedMotion();
    const away = reduceMotion ? 0 : 6;

    return (
        <AnimatePresence mode="wait" initial={false}>
            <motion.div
                key={id}
                className="space-y-1"
                initial={{ opacity: 0, y: away }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: "easeOut" } }}
                exit={{ opacity: 0, y: -away, transition: { duration: 0.12, ease: "easeIn" } }}
            >
                {children}
            </motion.div>
        </AnimatePresence>
    );
}
