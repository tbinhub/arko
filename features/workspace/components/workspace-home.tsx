import type { Route } from "next";
import Link from "next/link";
import { LayoutTemplate } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";
import { CreateDiagramButton } from "@/features/workspace/components/create-diagram-button";
import { DiagramPreview } from "@/features/workspace/components/diagram-preview";
import { HeroDiagramNotes } from "@/features/workspace/components/hero-diagram-notes";
import { WorkflowTemplatePreview } from "@/features/workspace/components/workflow-template-preview";
import { AgentHarnessTemplatePreview } from "@/features/templates/components/agent-harness-template-preview";
import { MicroservicesTemplatePreview } from "@/features/templates/components/microservices-template-preview";
import { RagTemplatePreview } from "@/features/templates/components/rag-template-preview";
import { UmlClassTemplatePreview } from "@/features/templates/components/uml-class-template-preview";
import { AwsTemplatePreview } from "@/features/templates/components/aws-template-preview";
import { ErdTemplatePreview } from "@/features/templates/components/erd-template-preview";

export function WorkspaceHome() {
    return (
        <main className="min-h-dvh overflow-hidden bg-background">
            <header className="absolute inset-x-0 top-0 z-20">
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

            <section className="relative isolate flex min-h-svh items-center overflow-hidden px-4 pt-20 pb-16 sm:px-6 sm:pt-24 sm:pb-20 lg:pt-24 lg:pb-24">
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
                <Reveal className="mx-auto flex max-w-6xl flex-col items-center text-center">
                    <HeroDiagramNotes />

                    <h1 className="mt-5 max-w-5xl text-5xl leading-[0.95] font-medium tracking-[-0.04em] text-balance sm:text-6xl lg:text-[5.25rem]">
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
                            Explore templates
                        </Link>
                    </div>
                </Reveal>
            </section>

            <section className="px-4 pt-12 pb-16 sm:px-6 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
                <div className="mx-auto max-w-6xl">
                    <Reveal className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div className="max-w-xl">
                            <p className="text-sm font-medium text-primary">Start creating</p>
                            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                                Choose your starting point
                            </h2>
                        </div>
                        <p className="max-w-md text-sm leading-6 text-muted-foreground sm:text-right">
                            Start with a canvas or explore a workflow template.
                        </p>
                    </Reveal>

                    <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
                        <Reveal>
                            <Card className="group gap-0 overflow-hidden py-0 shadow-none transition-[transform,border-color,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:border-primary/35 hover:shadow-lg">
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
                        </Reveal>

                        <Reveal delay={0.08}>
                            <Link
                                href="#templates"
                                className="group block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                            >
                                <Card className="h-full gap-0 overflow-hidden py-0 shadow-none transition-[transform,border-color,box-shadow] duration-300 ease-out group-hover:-translate-y-1 group-hover:border-chart-2/35 group-hover:shadow-lg">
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
                        </Reveal>
                    </div>
                </div>
            </section>

            <section
                id="templates"
                className="relative isolate scroll-mt-6 overflow-hidden bg-muted/20 px-4 py-16 sm:px-6 sm:py-20"
            >
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-48 -bottom-56 -z-10 size-[34rem] rounded-full bg-primary/8 blur-3xl"
                />
                <div className="mx-auto max-w-6xl">
                    <Reveal className="max-w-xl">
                        <p className="text-sm font-medium text-primary">Arko library</p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                            Workflow templates
                        </h2>
                        <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
                            Start with a template architecture, system design, and workflow
                            diagrams.
                        </p>
                    </Reveal>

                    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        <Reveal delay={0.08}>
                            <Link
                                href={"/templates/microservices" as Route}
                                className="group block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                            >
                                <Card className="gap-0 overflow-hidden py-0 shadow-none transition-[transform,border-color,box-shadow] duration-300 ease-out group-hover:-translate-y-1 group-hover:border-primary/35 group-hover:shadow-lg">
                                    <div className="h-64 border-b bg-muted/20">
                                        <MicroservicesTemplatePreview />
                                    </div>
                                    <CardContent className="p-5 sm:p-6">
                                        <h3 className="font-heading text-xl font-semibold tracking-tight">
                                            Microservices Architecture
                                        </h3>
                                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                            API gateway with storage and notification.
                                        </p>
                                    </CardContent>
                                </Card>
                            </Link>
                        </Reveal>
                        <Reveal delay={0.16}>
                            <Link
                                href={"/templates/rag" as Route}
                                className="group block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                            >
                                <Card className="gap-0 overflow-hidden py-0 shadow-none transition-[transform,border-color,box-shadow] duration-300 ease-out group-hover:-translate-y-1 group-hover:border-primary/35 group-hover:shadow-lg">
                                    <div className="h-64 border-b bg-muted/20">
                                        <RagTemplatePreview />
                                    </div>
                                    <CardContent className="p-5 sm:p-6">
                                        <h3 className="font-heading text-xl font-semibold tracking-tight">
                                            RAG Architecture
                                        </h3>
                                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                            Get context and ground answers for user.
                                        </p>
                                    </CardContent>
                                </Card>
                            </Link>
                        </Reveal>
                        <Reveal delay={0.24}>
                            <Link
                                href={"/templates/agent-harness" as Route}
                                className="group block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                            >
                                <Card className="gap-0 overflow-hidden py-0 shadow-none transition-[transform,border-color,box-shadow] duration-300 ease-out group-hover:-translate-y-1 group-hover:border-primary/35 group-hover:shadow-lg">
                                    <div className="h-64 border-b bg-muted/20">
                                        <AgentHarnessTemplatePreview />
                                    </div>
                                    <CardContent className="p-5 sm:p-6">
                                        <h3 className="font-heading text-xl font-semibold tracking-tight">
                                            Agent Architecture
                                        </h3>
                                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                            Agent loop with tools and guardrails.
                                        </p>
                                    </CardContent>
                                </Card>
                            </Link>
                        </Reveal>
                        <Reveal delay={0.32}>
                            <Link
                                href={"/templates/uml-class" as Route}
                                className="group block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                            >
                                <Card className="gap-0 overflow-hidden py-0 shadow-none transition-[transform,border-color,box-shadow] duration-300 ease-out group-hover:-translate-y-1 group-hover:border-primary/35 group-hover:shadow-lg">
                                    <div className="h-64 border-b bg-muted/20">
                                        <UmlClassTemplatePreview />
                                    </div>
                                    <CardContent className="p-5 sm:p-6">
                                        <h3 className="font-heading text-xl font-semibold tracking-tight">
                                            Class Schema
                                        </h3>
                                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                            Class Schema design with Arko.
                                        </p>
                                    </CardContent>
                                </Card>
                            </Link>
                        </Reveal>
                        <Reveal delay={0.4}>
                            <Link
                                href={"/templates/aws" as Route}
                                className="group block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                            >
                                <Card className="gap-0 overflow-hidden py-0 shadow-none transition-[transform,border-color,box-shadow] duration-300 ease-out group-hover:-translate-y-1 group-hover:border-primary/35 group-hover:shadow-lg">
                                    <div className="h-64 border-b bg-muted/20">
                                        <AwsTemplatePreview />
                                    </div>
                                    <CardContent className="p-5 sm:p-6">
                                        <h3 className="font-heading text-xl font-semibold tracking-tight">
                                            AWS Architecture
                                        </h3>
                                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                            Web Application in AWS architecture
                                        </p>
                                    </CardContent>
                                </Card>
                            </Link>
                        </Reveal>
                        <Reveal delay={0.48}>
                            <Link
                                href={"/templates/erd" as Route}
                                className="group block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                            >
                                <Card className="gap-0 overflow-hidden py-0 shadow-none transition-[transform,border-color,box-shadow] duration-300 ease-out group-hover:-translate-y-1 group-hover:border-primary/35 group-hover:shadow-lg">
                                    <div className="h-64 border-b bg-muted/20">
                                        <ErdTemplatePreview />
                                    </div>
                                    <CardContent className="p-5 sm:p-6">
                                        <h3 className="font-heading text-xl font-semibold tracking-tight">
                                            ERD Schema
                                        </h3>
                                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                            ERD Schema design with Arko
                                        </p>
                                    </CardContent>
                                </Card>
                            </Link>
                        </Reveal>
                    </div>
                </div>
            </section>
        </main>
    );
}
