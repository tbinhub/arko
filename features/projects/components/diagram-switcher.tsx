"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
    ChevronsUpDown,
    FileStack,
    MoreHorizontal,
    Plus,
    Search,
    Trash2,
    TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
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
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
    createDiagram,
    deleteDiagram,
    getProject,
    getProjectDiagrams,
    markDiagramOpened,
    renameDiagram,
} from "@/features/projects/lib/project-repository";
import { RenameDiagramDialog } from "./rename-diagram-dialog";

export function DiagramSwitcher({
    projectId,
    diagramId,
    currentTitle,
    onRename,
}: {
    projectId: string;
    diagramId: string;
    currentTitle: string;
    onRename: (title: string) => void;
}) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [renameTarget, setRenameTarget] = useState<{ id: string; title: string } | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
    const data = useLiveQuery(async () => {
        const [project, diagrams] = await Promise.all([
            getProject(projectId),
            getProjectDiagrams(projectId),
        ]);
        return { project, diagrams: diagrams.reverse() };
    }, [projectId]);
    const filteredDiagrams = useMemo(() => {
        const normalizedQuery = query.trim().toLocaleLowerCase();
        if (!normalizedQuery) return data?.diagrams ?? [];

        return (data?.diagrams ?? []).filter((diagram) =>
            diagram.title.toLocaleLowerCase().includes(normalizedQuery),
        );
    }, [data?.diagrams, query]);

    function changeOpen(nextOpen: boolean) {
        setOpen(nextOpen);
        if (!nextOpen) setQuery("");
    }

    function openDiagram(nextId: string) {
        if (nextId === diagramId) return;
        void markDiagramOpened(projectId, nextId);
        router.push(`/projects/${projectId}/diagrams/${nextId}` as Route);
    }

    async function addDiagram() {
        const document = await createDiagram(projectId);
        router.push(`/projects/${projectId}/diagrams/${document.id}` as Route);
    }

    async function renameSelectedDiagram(title: string) {
        if (!renameTarget) return;
        if (renameTarget.id === diagramId) onRename(title);
        await renameDiagram(renameTarget.id, title);
        setRenameTarget(null);
    }

    async function deleteSelectedDiagram() {
        if (!deleteTarget) return;
        const target = deleteTarget;
        setDeleteTarget(null);
        const nextId = await deleteDiagram(projectId, target.id);
        if (!nextId) return;
        toast.success("Diagram deleted");
        if (target.id === diagramId) {
            router.push(`/projects/${projectId}/diagrams/${nextId}` as Route);
        }
    }

    return (
        <>
            <DropdownMenu open={open} onOpenChange={changeOpen}>
                <DropdownMenuTrigger
                    render={
                        <Button
                            variant="ghost"
                            className="h-10 w-44 min-w-0 justify-start gap-2 px-2 data-popup-open:bg-muted sm:w-56"
                        />
                    }
                >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <FileStack className="size-4" />
                    </span>
                    <span className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                        <span className="truncate font-medium">{currentTitle}</span>
                        <span className="truncate text-xs text-muted-foreground">
                            {data?.project?.name ?? "Project"}
                        </span>
                    </span>
                    <ChevronsUpDown className="ml-auto size-4 shrink-0 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" sideOffset={4} className="w-60">
                    <DropdownMenuGroup>
                        <DropdownMenuLabel className="px-2 pt-2 pb-1.5">Workflow</DropdownMenuLabel>
                        <div className="px-1 pb-2" onKeyDown={(event) => event.stopPropagation()}>
                            <InputGroup className="h-8 bg-input/30 shadow-none">
                                <InputGroupAddon>
                                    <Search className="size-4" />
                                </InputGroupAddon>
                                <InputGroupInput
                                    value={query}
                                    placeholder="Search diagrams…"
                                    aria-label="Search diagrams"
                                    autoFocus
                                    onChange={(event) => setQuery(event.currentTarget.value)}
                                />
                            </InputGroup>
                        </div>
                        <div className="max-h-64 space-y-1 overflow-y-auto">
                            {filteredDiagrams.length ? (
                                filteredDiagrams.map((diagram) => (
                                    <div
                                        key={diagram.id}
                                        className={cn(
                                            "group/diagram flex items-center rounded-md focus-within:bg-accent hover:bg-accent",
                                            diagram.id === diagramId && "bg-accent font-medium",
                                        )}
                                    >
                                        <DropdownMenuItem
                                            className="min-w-0 flex-1 gap-2 rounded-r-none p-2 focus:bg-transparent"
                                            onClick={() => openDiagram(diagram.id)}
                                        >
                                            <span className="flex size-6 shrink-0 items-center justify-center rounded-md border bg-background">
                                                <FileStack className="size-3.5" />
                                            </span>
                                            <span className="min-w-0 flex-1 truncate">
                                                {diagram.title}
                                            </span>
                                        </DropdownMenuItem>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            aria-label={`Rename ${diagram.title}`}
                                            className="mr-1 shrink-0 opacity-100 sm:opacity-0 sm:group-focus-within/diagram:opacity-100 sm:group-hover/diagram:opacity-100"
                                            onClick={(event) => {
                                                event.preventDefault();
                                                event.stopPropagation();
                                                setOpen(false);
                                                setRenameTarget({
                                                    id: diagram.id,
                                                    title: diagram.title,
                                                });
                                            }}
                                        >
                                            <MoreHorizontal />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            aria-label={`Delete ${diagram.title}`}
                                            disabled={(data?.diagrams.length ?? 0) <= 1}
                                            className="mr-1 shrink-0 text-muted-foreground opacity-100 hover:bg-destructive/10 hover:text-destructive sm:opacity-0 sm:group-focus-within/diagram:opacity-100 sm:group-hover/diagram:opacity-100"
                                            onClick={(event) => {
                                                event.preventDefault();
                                                event.stopPropagation();
                                                setOpen(false);
                                                setDeleteTarget({
                                                    id: diagram.id,
                                                    title: diagram.title,
                                                });
                                            }}
                                        >
                                            <Trash2 />
                                        </Button>
                                    </div>
                                ))
                            ) : (
                                <p className="px-2 py-5 text-center text-sm text-muted-foreground">
                                    No diagrams found.
                                </p>
                            )}
                        </div>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                        <DropdownMenuItem className="gap-2 p-2" onClick={() => void addDiagram()}>
                            <span className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                                <Plus className="size-4" />
                            </span>
                            <span className="font-medium text-muted-foreground">New diagram</span>
                        </DropdownMenuItem>
                    </DropdownMenuGroup>
                </DropdownMenuContent>
            </DropdownMenu>

            <RenameDiagramDialog
                key={renameTarget ? `${renameTarget.id}:${renameTarget.title}` : "closed"}
                open={renameTarget !== null}
                initialTitle={renameTarget?.title ?? ""}
                onOpenChange={(nextOpen) => {
                    if (!nextOpen) setRenameTarget(null);
                }}
                onRename={renameSelectedDiagram}
            />

            <AlertDialog
                open={deleteTarget !== null}
                onOpenChange={(nextOpen) => {
                    if (!nextOpen) setDeleteTarget(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader className="place-items-center! items-center text-center!">
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-destructive/10">
                            <TriangleAlert className="size-6 text-destructive" />
                        </div>
                        <AlertDialogTitle>Delete this diagram?</AlertDialogTitle>
                        <AlertDialogDescription className="text-center">
                            {`"${deleteTarget?.title ?? ""}" will be permanently removed. This action cannot be undone.`}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={() => void deleteSelectedDiagram()}
                        >
                            Delete diagram
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
