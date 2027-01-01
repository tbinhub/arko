"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { motion } from "motion/react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
    ONBOARDING_VIDEO_HEIGHT,
    ONBOARDING_VIDEO_WIDTH,
    onboardingVideo,
    type OnboardingStep,
} from "@/features/onboarding/model/onboarding-steps";

// The last frame starts a little before the full length
const LAST_FRAME = 0.1;

export function StepVideo({
    step,
    autoPlay,
    next,
    onProgress,
    onEnded,
    onReplay,
}: {
    step: OnboardingStep;
    autoPlay: boolean;
    next?: OnboardingStep;
    onProgress?: (progress: number) => void;
    onEnded?: () => void;
    onReplay?: () => void;
}) {
    const { resolvedTheme } = useTheme();
    const video = useRef<HTMLVideoElement>(null);
    const [playing, setPlaying] = useState(false);
    const theme = resolvedTheme === "dark" ? "dark" : "light";
    const { src, poster } = onboardingVideo(step.id, theme);
    const nextSrc = next && onboardingVideo(next.id, theme).src;

    // The clip on screen stays until the new one has a picture and has faded in over it
    const [settledSrc, setSettledSrc] = useState(src);
    const [readySrc, setReadySrc] = useState<string | null>(null);
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const [currentSrc, setCurrentSrc] = useState(src);
    if (currentSrc !== src) {
        setCurrentSrc(src);
        // A quick second change fades from the clip that was already coming in
        if (readySrc === currentSrc) setSettledSrc(currentSrc);
    }
    const ready = readySrc === src || failedSrc === src || !autoPlay;
    const clips = settledSrc === src ? [src] : [settledSrc, src];

    // Fetching the following clip meanwhile avoids a wait between two clips
    useEffect(() => {
        if (playing && nextSrc) fetch(nextSrc).catch(() => undefined);
    }, [playing, nextSrc]);

    // Leaving a step while its clip still loads rejects the call and needs no answer
    useEffect(() => {
        if (autoPlay) video.current?.play().catch(() => undefined);
    }, [autoPlay, src]);

    // The bar reads the clock of the video on every frame so both always move together
    useEffect(() => {
        if (!playing) return;
        let frame = requestAnimationFrame(function follow() {
            const element = video.current;
            if (element) {
                const length = element.duration || step.seconds;
                onProgress?.(Math.min(1, element.currentTime / length));
                // Some builds of WebKit know neither the length nor the end of a clip
                if (Number.isNaN(element.duration) && element.currentTime >= length - LAST_FRAME) {
                    element.pause();
                    onEnded?.();
                    return;
                }
            }
            frame = requestAnimationFrame(follow);
        });
        return () => cancelAnimationFrame(frame);
    }, [playing, onProgress, onEnded, step.seconds]);

    function toggle() {
        const element = video.current;
        if (!element) return;
        if (!element.paused) {
            element.pause();
            return;
        }
        if (onReplay && element.currentTime >= (element.duration || step.seconds) - LAST_FRAME) {
            onReplay();
            return;
        }
        element.play().catch(() => undefined);
    }

    return (
        <div className="relative aspect-video overflow-hidden rounded-lg border bg-muted/40">
            {clips.map((clip) => {
                const current = clip === src;
                return (
                    <motion.video
                        key={clip}
                        ref={current ? video : undefined}
                        src={clip}
                        // The still shows the result and would spoil a clip that is about to start
                        poster={current && (!autoPlay || failedSrc === src) ? poster : undefined}
                        width={ONBOARDING_VIDEO_WIDTH}
                        height={ONBOARDING_VIDEO_HEIGHT}
                        muted
                        playsInline
                        preload="none"
                        aria-hidden={!current}
                        aria-label={`${step.title}. ${step.description}`}
                        className="absolute inset-0 size-full object-cover"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: !current || ready ? 1 : 0 }}
                        transition={{ duration: autoPlay ? 0.45 : 0, ease: "easeInOut" }}
                        onAnimationComplete={() => {
                            if (current && ready) setSettledSrc(src);
                        }}
                        onPlay={() => current && setPlaying(true)}
                        onPause={(event) => {
                            if (!current) return;
                            const { currentTime, duration } = event.currentTarget;
                            onProgress?.(Math.min(1, currentTime / (duration || step.seconds)));
                            setPlaying(false);
                        }}
                        onLoadedData={() => current && setReadySrc(src)}
                        onTimeUpdate={() => current && setReadySrc(src)}
                        onError={() => current && setFailedSrc(src)}
                        onEnded={() => {
                            if (!current) return;
                            onProgress?.(1);
                            onEnded?.();
                        }}
                    />
                );
            })}
            {failedSrc === src ? null : (
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="absolute right-2.5 bottom-2.5 bg-background/90 shadow-sm dark:bg-background/90"
                    aria-label={playing ? "Pause video" : "Play video"}
                    onClick={toggle}
                >
                    {playing ? <Pause /> : <Play />}
                </Button>
            )}
        </div>
    );
}
