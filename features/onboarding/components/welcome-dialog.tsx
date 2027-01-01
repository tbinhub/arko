"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { cn } from "cn";
import { motion, useMotionValue, useReducedMotion } from "motion/react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    onboardingSteps,
    type OnboardingStepId,
} from "@/features/onboarding/model/onboarding-steps";
import { StepProgress } from "./step-progress";
import { StepText } from "./step-text";
import { StepVideo } from "./step-video";

export function WelcomeDialog({
    canTour,
    onClose,
    onStartTour,
}: {
    canTour: boolean;
    onClose: () => void;
    onStartTour: () => void;
}) {
    const reduceMotion = useReducedMotion();
    const [stepId, setStepId] = useState<OnboardingStepId>("add");
    const progress = useMotionValue(0);
    const showProgress = useCallback((value: number) => progress.set(value), [progress]);
    const activeIndex = onboardingSteps.findIndex((step) => step.id === stepId);
    const step = onboardingSteps[activeIndex];
    const next = onboardingSteps[activeIndex + 1];

    // Arrows moving behind the blur would make the browser blur the page again on every frame
    useEffect(() => {
        const drawings = document.querySelectorAll<SVGSVGElement>(".react-flow__edges svg");
        drawings.forEach((drawing) => drawing.pauseAnimations());
        return () => drawings.forEach((drawing) => drawing.unpauseAnimations());
    }, []);

    function openStep(id: OnboardingStepId) {
        progress.set(0);
        setStepId(id);
    }

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto overscroll-contain p-5 sm:max-w-2xl sm:p-6">
                <DialogHeader className="pr-8">
                    <DialogTitle className="text-lg text-balance">Welcome to Arko</DialogTitle>
                    <DialogDescription>
                        {canTour
                            ? "Watch the basics, or build a small diagram yourself in about a minute."
                            : "Watch the basics, then start drawing or open a template."}
                    </DialogDescription>
                </DialogHeader>

                <Tabs
                    value={stepId}
                    onValueChange={(value) => openStep(value as OnboardingStepId)}
                    className="gap-4"
                >
                    <TabsContent value={step.id} className="space-y-4">
                        <StepVideo
                            step={step}
                            autoPlay={!reduceMotion}
                            next={reduceMotion ? undefined : next}
                            onProgress={showProgress}
                            onEnded={() => {
                                if (next && !reduceMotion) openStep(next.id);
                            }}
                            onReplay={reduceMotion ? undefined : () => openStep("add")}
                        />
                        <StepText id={step.id}>
                            <h3 className="font-heading text-base font-medium">{step.title}</h3>
                            <p className="text-sm text-muted-foreground">{step.description}</p>
                        </StepText>
                    </TabsContent>
                    <TabsList
                        variant="line"
                        aria-label="Clips"
                        className="isolate grid w-full grid-cols-3 gap-2 p-0 group-data-horizontal/tabs:h-auto"
                    >
                        {onboardingSteps.map((step, index) => (
                            <TabsTrigger
                                key={step.id}
                                value={step.id}
                                className="h-auto flex-col items-stretch gap-2 rounded-md px-2 pt-2.5 pb-2 text-left text-xs transition-colors after:hidden sm:text-sm"
                            >
                                {index === activeIndex ? (
                                    <motion.span
                                        layoutId="onboarding-step"
                                        className="absolute inset-0 -z-10 rounded-md bg-muted"
                                        transition={
                                            reduceMotion
                                                ? { duration: 0 }
                                                : { type: "spring", duration: 0.5, bounce: 0.12 }
                                        }
                                    />
                                ) : null}
                                <span className="relative">
                                    <StepProgress
                                        progress={progress}
                                        state={
                                            index < activeIndex
                                                ? "done"
                                                : index === activeIndex
                                                  ? "active"
                                                  : "ahead"
                                        }
                                    />
                                </span>
                                <span className="relative">
                                    <span className="mr-1.5 hidden tabular-nums sm:inline">
                                        {index + 1}
                                    </span>
                                    {step.label}
                                </span>
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                    {canTour ? (
                        <Button variant="ghost" size="lg" className="sm:mr-auto" onClick={onClose}>
                            Skip
                        </Button>
                    ) : null}
                    <Link
                        href="/#templates"
                        className={cn(
                            buttonVariants({ variant: "outline", size: "lg" }),
                            !canTour && "sm:ml-auto",
                        )}
                        onClick={onClose}
                    >
                        Use template
                    </Link>
                    <Button size="lg" onClick={canTour ? onStartTour : onClose}>
                        {canTour ? "Start tour" : "Start drawing"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
