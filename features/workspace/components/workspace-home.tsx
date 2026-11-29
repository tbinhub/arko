import Link from "next/link";
import { Boxes, Braces, GitBranch, LayoutTemplate } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import { CreateDiagramButton } from "@/features/workspace/components/create-diagram-button";
import { DiagramPreview } from "@/features/workspace/components/diagram-preview";
import { WorkflowTemplatePreview } from "@/features/workspace/components/workflow-template-preview";

export function WorkspaceHome() {
    return (
        <main className="min-h-dvh overflow-hidden bg-background">
            <header className="relative z-20 border-b bg-background/90 backdrop-blur-xl">
                <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
                    <BrandMark className="gap-2.5 [&_img]:size-7 [&_span]:text-lg" />
                    <CreateDiagramButton
                        showIcon={false}
                        className="h-9 rounded-full px-5 text-sm shadow-none"
                    >
                        Get Started
                    </CreateDiagramButton>
                </div>
            </header>

            <section className="relative isolate overflow-hidden border-b px-4 pt-14 pb-20 sm:px-6 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28">
                <div
                    aria-hidden="true"
                    className="arko-ambient-orb pointer-events-none absolute top-8 -left-52 -z-10 size-[32rem] rounded-full bg-primary/8 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="arko-ambient-orb arko-ambient-orb--reverse pointer-events-none absolute top-0 -right-52 -z-10 size-[34rem] rounded-full bg-chart-2/8 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[36rem] bg-[radial-gradient(color-mix(in_oklch,var(--border),transparent_38%)_1px,transparent_1px)] bg-size-[24px_24px] opacity-60 mask-[linear-gradient(to_bottom,black,transparent_90%)]"
                />
                <div className="arko-hero-enter mx-auto flex max-w-6xl flex-col items-center text-center">
                    <div
                        aria-hidden="true"
                        className="relative mb-9 h-28 w-full max-w-md sm:mb-11 sm:h-32"
                    >
                        <svg
                            className="absolute inset-0 size-full text-border"
                            viewBox="0 0 440 128"
                            fill="none"
                        >
                            <path d="M104 77C142 77 145 43 184 43H206" stroke="currentColor" />
                            <path d="M234 43H257C296 43 298 77 336 77" stroke="currentColor" />
                            <path d="M220 57V96" stroke="currentColor" />
                        </svg>
                        <div className="absolute top-11 left-[9%] grid size-16 -rotate-6 place-items-center rounded-xl border bg-background shadow-sm sm:left-[12%]">
                            <Braces className="size-6 text-primary" strokeWidth={1.7} />
                        </div>
                        <div className="absolute top-0 left-1/2 grid size-16 -translate-x-1/2 rotate-3 place-items-center rounded-xl border bg-background shadow-sm">
                            <GitBranch className="size-6" strokeWidth={1.7} />
                        </div>
                        <div className="absolute top-11 right-[9%] grid size-16 rotate-6 place-items-center rounded-xl border bg-background shadow-sm sm:right-[12%]">
                            <Boxes className="size-6 text-chart-2" strokeWidth={1.7} />
                        </div>
                    </div>

                    <p className="font-mono text-[0.6875rem] font-medium tracking-[0.22em] text-muted-foreground uppercase sm:text-xs">
                        Architecture · Systems · Workflows
                    </p>
                    <h1 className="mt-5 max-w-5xl text-5xl leading-[0.95] font-medium tracking-[-0.055em] text-balance sm:text-6xl lg:text-[5.25rem]">
                        <span className="block">Visualize systems.</span>
                        <span className="block text-primary">Simplify complexity.</span>
                    </h1>
                    <p className="mt-7 max-w-2xl text-base leading-7 text-muted-foreground text-balance sm:text-lg">
                        Create a visual space for ideas, architecture, and system workflows.
                    </p>
                    <div className="mt-9 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                        <CreateDiagramButton className="h-11 rounded-full px-6 shadow-none">
                            Create canvas
                        </CreateDiagramButton>
                        <Link
                            href="#templates"
                            className={cn(
                                buttonVariants({ variant: "outline", size: "lg" }),
                                "h-11 rounded-full px-6 shadow-none",
                            )}
                        >
                            Browse templates
                        </Link>
                    </div>
                </div>
            </section>

            <section className="px-4 py-16 sm:px-6 sm:py-20 lg:py-24">
                <div className="mx-auto max-w-6xl">
                    <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div className="max-w-xl">
                            <p className="text-sm font-medium text-primary">Start creating</p>
                            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                                Choose your starting point
                            </h2>
                        </div>
                        <p className="max-w-md text-sm leading-6 text-muted-foreground sm:text-right">
                            Begin with a clean canvas or explore a structured workflow template.
                        </p>
                    </div>

                    <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
                        <Card className="group gap-0 overflow-hidden py-0 shadow-none transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-primary/35 hover:shadow-lg">
                            <div className="h-52 border-b bg-muted/20 sm:h-64">
                                <DiagramPreview accent="emerald" density="empty" />
                            </div>
                            <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
                                <div>
                                    <h3 className="font-heading text-xl font-semibold tracking-tight">
                                        Create a new canvas
                                    </h3>
                                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                        Start with an open canvas and shape the system your way.
                                    </p>
                                </div>
                                <CreateDiagramButton
                                    variant="outline"
                                    className="h-10 rounded-full shadow-none sm:shrink-0"
                                >
                                    Create canvas
                                </CreateDiagramButton>
                            </CardContent>
                        </Card>

                        <Link
                            href="#templates"
                            className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                            <Card className="h-full gap-0 overflow-hidden py-0 shadow-none transition-[transform,border-color,box-shadow] duration-200 group-hover:-translate-y-1 group-hover:border-chart-2/35 group-hover:shadow-lg">
                                <div className="h-52 border-b bg-muted/20 sm:h-64">
                                    <WorkflowTemplatePreview />
                                </div>
                                <CardContent className="flex items-end justify-between gap-4 p-5 sm:p-6">
                                    <div>
                                        <h3 className="font-heading text-xl font-semibold tracking-tight">
                                            Workflow templates
                                        </h3>
                                        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                                            Start from a template workflow.
                                        </p>
                                    </div>
                                    <LayoutTemplate className="mb-1 size-5 shrink-0 text-primary" />
                                </CardContent>
                            </Card>
                        </Link>
                    </div>
                </div>
            </section>

            <section
                id="templates"
                className="relative isolate scroll-mt-6 overflow-hidden border-t bg-muted/20 px-4 py-16 sm:px-6 sm:py-20"
            >
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-48 -bottom-56 -z-10 size-[34rem] rounded-full bg-primary/8 blur-3xl"
                />
                <div className="mx-auto max-w-6xl">
                    <div className="max-w-xl">
                        <p className="text-sm font-medium text-primary">Arko library</p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                            Workflow templates
                        </h2>
                        <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
                            Start with a template architecture, system design, and workflow
                            diagrams.
                        </p>
                    </div>

                    <Empty className="mt-8 min-h-64 border bg-background shadow-none">
                        <EmptyHeader>
                            <EmptyMedia variant="icon" className="bg-primary/10 text-primary">
                                <LayoutTemplate />
                            </EmptyMedia>
                            <EmptyTitle>Template library is coming next</EmptyTitle>
                            <EmptyDescription>
                                For now, start with a blank canvas. Curated Arko workflows will
                                appear here as they are ready.
                            </EmptyDescription>
                        </EmptyHeader>
                        <CreateDiagramButton variant="outline" className="h-10">
                            Create canvas
                        </CreateDiagramButton>
                    </Empty>
                </div>
            </section>
        </main>
    );
}
