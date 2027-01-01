"use client";

import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useNodesInitialized, useReactFlow } from "@xyflow/react";
import { cn } from "cn";
import { Check, Play, X } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { createPortal } from "react-dom";
import { Button, buttonVariants } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useDiagramStoreApi } from "@/features/diagram/store/diagram-store-provider";
import { nodeLibraryGroups } from "@/features/diagram/library/node-library";
import type { DiagramNode } from "@/features/diagram/model/types";
import { getAbsolutePosition } from "@/features/diagram/nodes/group/group-selection";
import { onboardingSteps } from "@/features/onboarding/model/onboarding-steps";
import {
    besideLast,
    STARTER_FRAME,
    STARTER_LAST_ID,
    STARTER_LIBRARY_ITEM,
} from "@/features/onboarding/model/starter-diagram";
import {
    padBox,
    placeCard,
    unionBox,
    type Box,
    type Side,
} from "@/features/onboarding/model/tour-geometry";
import {
    findAddedNode,
    findConnection,
    isCustomized,
} from "@/features/onboarding/model/tour-progress";
import { createProject } from "@/features/projects/lib/project-repository";
import { StepText } from "./step-text";
import { StepVideo } from "./step-video";

const FINISH = onboardingSteps.length;
const DONE_PAUSE = 850;

const libraryGroup = nodeLibraryGroups.find((group) =>
    group.items.some((item) => item.id === STARTER_LIBRARY_ITEM),
);

const targets = {
    library: `[data-onboarding="library-${STARTER_LIBRARY_ITEM}"]`,
    closedGroup: `[data-onboarding="library-group-${libraryGroup?.id}"][aria-expanded="false"]`,
    inspector: '[data-onboarding="inspector"] .bg-sidebar',
    showLibrary: '[aria-label="Show component library"]',
    showInspector: '[aria-label="Show configuration panel"]',
} as const;

const cardSides: readonly (readonly Side[])[] = [
    ["bottom", "top"],
    ["bottom", "top"],
    ["left"],
    ["bottom", "top"],
];

type Layout = {
    hole: Box | null;
    card: { x: number; y: number };
    from: Box | null;
    to: Box | null;
};

// The page left behind stays hidden in the document and must not be picked
function find(selector: string) {
    for (const element of document.querySelectorAll<HTMLElement>(selector)) {
        if (element.getClientRects().length > 0) return element;
    }
    return null;
}

function findNode(id: string) {
    return find(`.react-flow__node[data-id="${CSS.escape(id)}"]`);
}

// Scrolling only the panel keeps the page itself in place
function scrollLibraryTo(item: HTMLElement | null) {
    const panel = item?.closest('[data-slot="scroll-area-viewport"]');
    if (!item || !panel) return;
    const itemBox = item.getBoundingClientRect();
    const panelBox = panel.getBoundingClientRect();
    panel.scrollTop += itemBox.y - panelBox.y - panelBox.height / 3;
}

function boxOf(element: Element | null): Box | null {
    const rect = element?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}

export function Tour({ onClose }: { onClose: () => void }) {
    const storeApi = useDiagramStoreApi();
    const router = useRouter();
    const reduceMotion = useReducedMotion();
    const nodesReady = useNodesInitialized();
    const { setCenter } = useReactFlow();
    const card = useRef<HTMLElement>(null);

    const [stepIndex, setStepIndex] = useState(0);
    const [added, setAdded] = useState<DiagramNode | null>(null);
    const [done, setDone] = useState(false);
    const [gliding, setGliding] = useState(true);
    const [watching, setWatching] = useState(false);
    const [layout, setLayout] = useState<Layout | null>(null);

    const finished = stepIndex === FINISH;
    const step = onboardingSteps[Math.min(stepIndex, FINISH - 1)];
    const addedId = added?.id ?? null;

    // Each step first brings what it talks about into view
    useEffect(() => {
        if (!nodesReady) return;
        const { getState } = storeApi;

        function frameDiagram() {
            const canvas = boxOf(find(".react-flow"));
            if (!canvas) return;
            void setCenter(STARTER_FRAME.width / 2, STARTER_FRAME.height / 2, {
                zoom: Math.max(0.35, Math.min(1, (canvas.width - 56) / STARTER_FRAME.width)),
                duration: reduceMotion ? 0 : 500,
            });
        }

        const timer = window.setTimeout(() => {
            if (finished) {
                // Without its handles the finished diagram shows its arrows completely
                getState().clearSelection();
                const edge = addedId && findConnection(getState().document, addedId);
                if (edge && edge.data && !edge.data.animation.enabled) {
                    const animation = { ...edge.data.animation, enabled: true, mode: "dash" };
                    getState().updateConnectionEdge(edge.id, {
                        ...edge.data,
                        animation: animation as typeof edge.data.animation,
                    });
                }
            } else if (step.id === "add") {
                find(targets.showLibrary)?.click();
                card.current?.focus({ preventScroll: true });
            } else if (step.id === "connect") {
                // A selected node shows its resize handles instead of its connection points
                getState().clearSelection();
            } else if (addedId) {
                find(targets.showInspector)?.click();
                getState().selectComponentNode(addedId);
            }
        }, 120);
        // Panels need a moment to open before there is something to scroll to or to measure
        const groupTimer = window.setTimeout(() => {
            frameDiagram();
            if (step.id === "add") find(targets.closedGroup)?.click();
        }, 360);
        const scrollTimer = window.setTimeout(() => {
            if (step.id === "add") scrollLibraryTo(find(targets.library));
        }, 640);
        return () => {
            window.clearTimeout(timer);
            window.clearTimeout(groupTimer);
            window.clearTimeout(scrollTimer);
        };
    }, [step.id, finished, addedId, nodesReady, storeApi, setCenter, reduceMotion]);

    // The spotlight glides between steps and follows its target without delay after that
    useEffect(() => {
        const timer = window.setTimeout(() => setGliding(false), 700);
        return () => window.clearTimeout(timer);
    }, [stepIndex]);

    // Finds out when the user has really done the step
    useEffect(() => {
        if (done || finished) return;
        const before = storeApi.getState().document;
        const knownIds = new Set(before.nodes.map((node) => node.id));
        const dataBefore = before.nodes.find((node) => node.id === addedId)?.data;

        let settled = false;
        function check() {
            if (settled) return;
            const graph = storeApi.getState().document;
            if (step.id === "add") {
                const node = findAddedNode(graph, knownIds);
                if (!node) return;
                settled = true;
                setAdded(node);
                setDone(true);
                const last = graph.nodes.find((item) => item.id === STARTER_LAST_ID);
                if (last) {
                    const byId = new Map(graph.nodes.map((item) => [item.id, item]));
                    const placed = { ...last, position: getAbsolutePosition(last, byId) };
                    storeApi.getState().placeNode(node.id, besideLast(placed, node));
                }
                return;
            }
            // Deleting or undoing the new node leads back to adding one
            if (!addedId || !graph.nodes.some((node) => node.id === addedId)) {
                setAdded(null);
                setGliding(true);
                setStepIndex(0);
                return;
            }
            if (step.id === "connect") {
                const edge = findConnection(graph, addedId);
                if (!edge) return;
                settled = true;
                setDone(true);
                // Meeting in the middle of both sides keeps the arrow straight
                const fromLast = edge.source === STARTER_LAST_ID;
                if (!fromLast && edge.target !== STARTER_LAST_ID) return;
                storeApi.getState().reconnectConnectionEdge(edge.id, {
                    source: edge.source,
                    target: edge.target,
                    sourceHandle: fromLast ? "right" : "left",
                    targetHandle: fromLast ? "left" : "right",
                });
            }
            if (step.id === "customize" && dataBefore && isCustomized(graph, addedId, dataBefore)) {
                setDone(true);
            }
        }

        return storeApi.subscribe(check);
    }, [step.id, addedId, done, finished, storeApi]);

    useEffect(() => {
        if (!done) return;
        const timer = window.setTimeout(() => {
            setGliding(true);
            setDone(false);
            setStepIndex((index) => index + 1);
        }, DONE_PAUSE);
        return () => window.clearTimeout(timer);
    }, [done]);

    // Nodes and panels move on their own so the spotlight reads their place on every frame
    useEffect(() => {
        let frame = 0;
        let lastKey = "";

        function measure() {
            const isConnecting = step.id === "connect";
            const last = isConnecting ? boxOf(findNode(STARTER_LAST_ID)) : null;
            const node = isConnecting && addedId ? boxOf(findNode(addedId)) : null;
            const boxes = (
                finished
                    ? storeApi.getState().document.nodes.map(({ id }) => boxOf(findNode(id)))
                    : {
                          add: [boxOf(find(targets.library))],
                          connect: [last, node],
                          customize: [boxOf(find(targets.inspector))],
                      }[step.id]
            ).filter((box) => box !== null);
            const union = unionBox(boxes);
            const hole = union && padBox(union, isConnecting || finished ? 24 : 6);
            const next: Layout = {
                hole,
                from: last,
                to: isConnecting ? node : null,
                card: placeCard(
                    hole,
                    {
                        width: card.current?.offsetWidth ?? 340,
                        height: card.current?.offsetHeight ?? 200,
                    },
                    { width: window.innerWidth, height: window.innerHeight },
                    cardSides[stepIndex],
                ),
            };
            const key = JSON.stringify(next);
            if (key !== lastKey) {
                lastKey = key;
                setLayout(next);
            }
            frame = requestAnimationFrame(measure);
        }

        frame = requestAnimationFrame(measure);
        return () => cancelAnimationFrame(frame);
    }, [step.id, stepIndex, addedId, finished, storeApi]);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.key !== "Escape" || event.defaultPrevented || watching) return;
            const target = event.target;
            // Escape first belongs to an open menu or to the field being edited
            if (target instanceof Element && target.closest("input, textarea")) return;
            if (find('[data-slot="popover-content"], [data-slot="dropdown-menu-content"]')) return;
            onClose();
        }
        window.addEventListener("keydown", onKeyDown, true);
        return () => window.removeEventListener("keydown", onKeyDown, true);
    }, [onClose, watching]);

    function doStep() {
        const state = storeApi.getState();
        if (step.id === "add") find(targets.library)?.click();
        if (step.id === "connect" && addedId) {
            state.connect({
                source: STARTER_LAST_ID,
                target: addedId,
                sourceHandle: "right",
                targetHandle: "left",
            });
        }
        if (step.id === "customize" && added?.type === "shape") {
            state.updateShapeNode(added.id, { text: "Orders", preset: "green" });
        }
        if (step.id === "customize" && added?.type === "component") {
            state.updateComponentNode(added.id, { ...added.data, title: "Orders DB" });
        }
    }

    async function startProject() {
        const { project, document: diagram } = await createProject();
        onClose();
        router.push(`/projects/${project.id}/diagrams/${diagram.id}` as Route);
    }

    if (!layout) return null;
    const { hole, from, to } = layout;
    const glide =
        gliding && !reduceMotion
            ? "transition-[translate,width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            : undefined;

    return createPortal(
        <>
            {hole && !finished ? (
                <div
                    aria-hidden="true"
                    data-onboarding="spotlight"
                    className={cn(
                        "pointer-events-none fixed top-0 left-0 z-40 rounded-xl",
                        "shadow-[0_0_0_2px_var(--primary),0_0_0_200vmax_rgb(0_0_0/0.4)] dark:shadow-[0_0_0_2px_var(--primary),0_0_0_200vmax_rgb(0_0_0/0.5)]",
                        glide,
                    )}
                    style={{
                        translate: `${hole.x}px ${hole.y}px`,
                        width: hole.width,
                        height: hole.height,
                    }}
                />
            ) : null}
            {from && to && !done && !gliding ? (
                <DragHint from={from} to={to} animated={!reduceMotion} />
            ) : null}

            <section
                ref={card}
                tabIndex={-1}
                aria-label="Arko tour"
                className={cn(
                    "fixed top-0 left-0 z-45 w-85 max-w-[calc(100vw-1.5rem)] rounded-xl bg-popover p-4 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none",
                    glide,
                )}
                style={{ translate: `${layout.card.x}px ${layout.card.y}px` }}
            >
                <div className="flex items-center gap-3">
                    <div className="flex flex-1 gap-1" aria-hidden="true">
                        {onboardingSteps.map((item, index) => (
                            <span
                                key={item.id}
                                className="h-1 flex-1 overflow-hidden rounded-full bg-muted-foreground/20"
                            >
                                <span
                                    className={cn(
                                        "block size-full origin-left rounded-full bg-primary transition-transform duration-300 ease-out motion-reduce:transition-none",
                                        index < stepIndex || (index === stepIndex && done)
                                            ? "scale-x-100"
                                            : "scale-x-0",
                                    )}
                                />
                            </span>
                        ))}
                    </div>
                    {finished ? (
                        <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label="Close tour"
                            onClick={onClose}
                        >
                            <X />
                        </Button>
                    ) : (
                        <span className="text-xs text-muted-foreground tabular-nums">
                            {stepIndex + 1} of {onboardingSteps.length}
                        </span>
                    )}
                </div>

                <div aria-live="polite" className="mt-3">
                    <StepText id={finished ? "finish" : step.id}>
                        <h2 className="flex items-center gap-1.5 font-heading text-base font-medium">
                            {done ? (
                                <Check
                                    className="size-4 text-primary"
                                    strokeWidth={2.5}
                                    aria-hidden
                                />
                            ) : null}
                            {finished ? "Your first diagram is ready" : done ? "Done" : step.title}
                        </h2>
                        <p className="leading-5 text-muted-foreground">
                            {finished
                                ? "Save it using export, or create something of your own."
                                : step.task}
                        </p>
                    </StepText>
                </div>

                {finished ? (
                    <div className="mt-4 flex justify-end gap-2">
                        <Link
                            href="/#templates"
                            className={buttonVariants({ variant: "outline" })}
                            onClick={onClose}
                        >
                            Use templates
                        </Link>
                        <Button onClick={() => void startProject()}>New project</Button>
                    </div>
                ) : (
                    <div className="mt-4 flex items-center gap-2">
                        <Button variant="ghost" className="mr-auto -ml-2.5" onClick={onClose}>
                            Skip
                        </Button>
                        <Button variant="ghost" onClick={() => setWatching(true)}>
                            <Play />
                            Watch
                        </Button>
                        <Button variant="outline" disabled={done} onClick={doStep}>
                            Make it for me
                        </Button>
                    </div>
                )}
            </section>

            <Dialog open={watching} onOpenChange={setWatching}>
                <DialogContent className="sm:max-w-2xl">
                    <DialogHeader className="pr-8">
                        <DialogTitle>{step.title}</DialogTitle>
                        <DialogDescription>{step.description}</DialogDescription>
                    </DialogHeader>
                    <StepVideo step={step} autoPlay={!reduceMotion} />
                </DialogContent>
            </Dialog>
        </>,
        document.body,
    );
}

/** Shows where to press and where to let go. */
function DragHint({ from, to, animated }: { from: Box; to: Box; animated: boolean }) {
    const start = { x: from.x + from.width, y: from.y + from.height / 2 };
    const end = { x: to.x, y: to.y + to.height / 2 };

    return (
        <svg
            aria-hidden="true"
            data-onboarding="hint"
            className="pointer-events-none fixed inset-0 z-40 size-full text-primary"
        >
            <line
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                className="arko-edge-flow opacity-60"
            />
            <circle cx={start.x} cy={start.y} r={5} fill="currentColor" />
            <circle cx={end.x} cy={end.y} r={5} fill="none" stroke="currentColor" strokeWidth={2} />
            {animated ? (
                <circle r={6} cy={start.y} fill="currentColor">
                    <animate
                        attributeName="cx"
                        values={`${start.x};${end.x};${end.x}`}
                        keyTimes="0;0.7;1"
                        dur="1.8s"
                        repeatCount="indefinite"
                    />
                    <animate
                        attributeName="cy"
                        values={`${start.y};${end.y};${end.y}`}
                        keyTimes="0;0.7;1"
                        dur="1.8s"
                        repeatCount="indefinite"
                    />
                    <animate
                        attributeName="opacity"
                        values="0;1;1;0"
                        keyTimes="0;0.1;0.75;1"
                        dur="1.8s"
                        repeatCount="indefinite"
                    />
                </circle>
            ) : null}
        </svg>
    );
}
