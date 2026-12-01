"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { FolderKanban, Plus, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand-mark";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/components/ui/empty";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
    createProject,
    deleteProject,
    duplicateProject,
    getProjectSummaries,
    renameProject,
} from "@/features/projects/lib/project-repository";
import type { ProjectSummary } from "@/features/projects/model/types";
import { ProjectCard } from "./project-card";
import { ProjectNameDialog } from "./project-name-dialog";

export function ProjectsScreen() {
    const router = useRouter();
    const projects = useLiveQuery(getProjectSummaries, []);
    const [createOpen, setCreateOpen] = useState(false);
    const [renaming, setRenaming] = useState<ProjectSummary | null>(null);
    const [deleting, setDeleting] = useState<ProjectSummary | null>(null);

    async function create(name: string) {
        const { project, document } = await createProject(name);
        router.push(`/projects/${project.id}/diagrams/${document.id}` as Route);
    }

    async function duplicate(project: ProjectSummary) {
        await duplicateProject(project.id);
        toast.success("Project duplicated");
    }

    async function remove() {
        if (!deleting) return;
        await deleteProject(deleting.id);
        setDeleting(null);
        toast.success("Project deleted");
    }

    return (
        <main className="min-h-dvh bg-background">
            <header className="border-b">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <BrandMark className="gap-2.5 [&_img]:size-7 [&_span]:text-lg" />
                    <Button className="h-9" onClick={() => setCreateOpen(true)}>
                        <Plus />
                        Create new project
                    </Button>
                </div>
            </header>

            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
                <Reveal className="flex items-end justify-between gap-6">
                    <div>
                        <p className="text-sm font-medium text-primary">Your workspace</p>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                            Workspace Projects
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
                            Software architecture, system design, and workflow diagrams in one
                            place.
                        </p>
                    </div>
                </Reveal>

                {projects === undefined ? (
                    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 3 }, (_, index) => (
                            <Skeleton key={index} className="h-72 rounded-xl" />
                        ))}
                    </div>
                ) : projects.length ? (
                    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {projects.map((project, index) => (
                            <Reveal key={project.id} delay={Math.min(index * 0.05, 0.2)}>
                                <ProjectCard
                                    project={project}
                                    onRename={() => setRenaming(project)}
                                    onDuplicate={() => void duplicate(project)}
                                    onDelete={() => setDeleting(project)}
                                />
                            </Reveal>
                        ))}
                    </div>
                ) : (
                    <Reveal>
                        <Empty className="mt-10 min-h-80 border bg-muted/15 sm:min-h-88">
                            <EmptyHeader>
                                <EmptyMedia variant="icon" className="bg-primary/10 text-primary">
                                    <FolderKanban />
                                </EmptyMedia>
                                <EmptyTitle>Create your first project</EmptyTitle>
                                <EmptyDescription>
                                    A project keeps all diagrams for one system or product together.
                                </EmptyDescription>
                            </EmptyHeader>
                            <Button className="h-9" onClick={() => setCreateOpen(true)}>
                                <Plus />
                                Create new project
                            </Button>
                        </Empty>
                    </Reveal>
                )}
            </section>

            <ProjectNameDialog
                open={createOpen}
                title="Create a project"
                description="Give this workspace a name. You can change it later."
                submitLabel="Create project"
                onOpenChange={setCreateOpen}
                onSubmit={create}
            />
            <ProjectNameDialog
                open={renaming !== null}
                title="Change project name"
                description="Use a name that makes this system easy to work."
                submitLabel="Save name"
                initialName={renaming?.name}
                onOpenChange={(open) => !open && setRenaming(null)}
                onSubmit={async (name) => {
                    if (renaming) await renameProject(renaming.id, name);
                }}
            />
            <AlertDialog
                open={deleting !== null}
                onOpenChange={(open) => !open && setDeleting(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader className="place-items-center! items-center text-center!">
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-destructive/10">
                            <TriangleAlert className="size-6 text-destructive" />
                        </div>
                        <AlertDialogTitle>
                            Are you absolutely sure you want to delete?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-center">
                            This action cannot be undone. This will permanently remove the project
                            and all diagrams stored inside it.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={() => void remove()}>
                            Delete project
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </main>
    );
}
