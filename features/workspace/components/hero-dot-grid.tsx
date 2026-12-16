"use client";

import { useEffect, useRef } from "react";

const SPACING = 26;
const BASE_RADIUS = 1.1;
const SPOTLIGHT_RADIUS = 210;
const HALO_RADIUS = 280;
// The grid scrolls a little slower than the page, which gives the hero some depth.
const PARALLAX = 0.35;

type Palette = { dot: string; accent: string };

function readPalette(element: HTMLElement): Palette {
    const styles = getComputedStyle(element);
    return {
        dot: styles.getPropertyValue("--muted-foreground").trim() || "#71717a",
        accent: styles.getPropertyValue("--primary").trim() || "#16a34a",
    };
}

/**
 * A quiet dot grid behind the hero: a slow light wave runs across it, and the dots near the
 * pointer grow and take the brand colour. Without a pointer (phones), the light drifts on its own.
 */
export function HeroDotGrid() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context) return;

        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let palette = readPalette(canvas);
        let width = 0;
        let height = 0;
        let frame = 0;
        let visible = true;
        const pointer = { x: 0, y: 0, active: false, lastMove: 0 };
        const light = { x: 0, y: 0, strength: 0 };

        function resize() {
            const rect = canvas!.getBoundingClientRect();
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            width = rect.width;
            height = rect.height;
            canvas!.width = Math.round(width * ratio);
            canvas!.height = Math.round(height * ratio);
            context!.setTransform(ratio, 0, 0, ratio, 0, 0);
            light.x = width / 2;
            light.y = height * 0.35;
        }

        function draw(time: number) {
            const seconds = time / 1000;
            const offsetY = reduceMotion ? 0 : (window.scrollY * PARALLAX) % SPACING;

            // With no recent pointer movement, the light wanders slowly around the hero.
            const idle = !pointer.active || time - pointer.lastMove > 2500;
            const targetX = idle ? width / 2 + Math.sin(seconds * 0.35) * width * 0.28 : pointer.x;
            const targetY = idle
                ? height * 0.38 + Math.cos(seconds * 0.27) * height * 0.16
                : pointer.y;
            const follow = idle ? 0.02 : 0.18;
            light.x += (targetX - light.x) * follow;
            light.y += (targetY - light.y) * follow;
            light.strength += ((idle ? 0.55 : 1) - light.strength) * 0.05;

            context!.clearRect(0, 0, width, height);

            // A faint brand-coloured halo sits under the lit dots.
            if (!reduceMotion) {
                const halo = context!.createRadialGradient(
                    light.x,
                    light.y,
                    0,
                    light.x,
                    light.y,
                    HALO_RADIUS,
                );
                halo.addColorStop(0, palette.accent);
                halo.addColorStop(1, "transparent");
                context!.globalAlpha = 0.07 * light.strength;
                context!.fillStyle = halo;
                context!.fillRect(
                    light.x - HALO_RADIUS,
                    light.y - HALO_RADIUS,
                    HALO_RADIUS * 2,
                    HALO_RADIUS * 2,
                );
            }

            for (let y = SPACING / 2 - offsetY; y < height + SPACING; y += SPACING) {
                for (let x = SPACING / 2; x < width; x += SPACING) {
                    // A broad diagonal wave lifts rows of dots in turn.
                    const wave = reduceMotion
                        ? 0
                        : Math.max(0, Math.sin(x * 0.006 + y * 0.004 - seconds * 0.9)) ** 3;
                    const distance = Math.hypot(x - light.x, y - light.y);
                    const glow = reduceMotion
                        ? 0
                        : Math.max(0, 1 - distance / SPOTLIGHT_RADIUS) ** 1.6 * light.strength;

                    context!.globalAlpha = Math.min(1, 0.2 + wave * 0.22 + glow * 0.6);
                    context!.fillStyle = glow > 0.12 ? palette.accent : palette.dot;
                    context!.beginPath();
                    context!.arc(x, y, BASE_RADIUS + wave * 0.35 + glow * 1.1, 0, Math.PI * 2);
                    context!.fill();
                }
            }
            context!.globalAlpha = 1;
        }

        function loop(time: number) {
            draw(time);
            if (visible && !reduceMotion) frame = requestAnimationFrame(loop);
        }

        function start() {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(loop);
        }

        function handlePointerMove(event: PointerEvent) {
            if (event.pointerType !== "mouse") return;
            const rect = canvas!.getBoundingClientRect();
            pointer.x = event.clientX - rect.left;
            pointer.y = event.clientY - rect.top;
            pointer.active = pointer.y >= 0 && pointer.y <= rect.height;
            pointer.lastMove = performance.now();
        }

        resize();
        start();

        const resizeObserver = new ResizeObserver(() => {
            resize();
            if (reduceMotion) start();
        });
        resizeObserver.observe(canvas);

        // Stop drawing while the hero is scrolled out of view.
        const intersectionObserver = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible) start();
        });
        intersectionObserver.observe(canvas);

        // Pick up the new colours when the theme switches between light and dark.
        const themeObserver = new MutationObserver(() => {
            palette = readPalette(canvas);
            if (reduceMotion) start();
        });
        themeObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["class", "style"],
        });

        window.addEventListener("pointermove", handlePointerMove, { passive: true });

        return () => {
            cancelAnimationFrame(frame);
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
            themeObserver.disconnect();
            window.removeEventListener("pointermove", handlePointerMove);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 size-full mask-[radial-gradient(ellipse_75%_70%_at_50%_40%,black_35%,transparent)]"
        />
    );
}
