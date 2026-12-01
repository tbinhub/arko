"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type RevealProps = {
    children: ReactNode;
    className?: string;
    delay?: number;
    distance?: number;
    once?: boolean;
};

export function Reveal({
    children,
    className,
    delay = 0,
    distance = 16,
    once = true,
}: RevealProps) {
    const shouldReduceMotion = useReducedMotion();

    return (
        <motion.div
            className={cn(className)}
            initial={shouldReduceMotion ? false : { opacity: 0, y: distance }}
            whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once, amount: 0.18 }}
            transition={{
                duration: shouldReduceMotion ? 0 : 0.55,
                delay: shouldReduceMotion ? 0 : delay,
                ease: [0.16, 1, 0.3, 1],
            }}
        >
            {children}
        </motion.div>
    );
}
