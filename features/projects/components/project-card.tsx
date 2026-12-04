"use client";

import type { Route } from "next";
import Link from "next/link";
import { Clock3, Copy, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DiagramPreview } from "@/features/workspace/components/diagram-preview";
import { WorkflowTemplatePreview } from "@/features/workspace/components/workflow-template-preview";
import type { ProjectSummary } from "@/features/projects/model/types";

type ProjectCardProps = {
    project: ProjectSummary;
    onRename: () => void;
    onDuplicate: () => void;
    onDelete: () => void;
};

function updatedLabel(value: string) {
    return new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(new Date(value));
}

export function ProjectCard({ project, onRename, onDuplicate, onDelete }: ProjectCardProps) {
    const href = `/projects/${project.id}` as Route;

    return (
        <Card className="group gap-0 py-0 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <Link
                href={href}
                className="block outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
                <div className="h-44 border-b bg-muted/20">
                    {project.previewDiagram?.nodes.length ? (
                        <WorkflowTemplatePreview compact />
                    ) : (
                        <DiagramPreview accent="blue" density="empty" />
                    )}
                </div>
            </Link>
            <CardContent className="px-5 py-4.5">
                <Link
                    href={href}
                    className="block min-w-0 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                    <CardTitle className="truncate text-base leading-snug font-medium">
                        {project.name}
                    </CardTitle>
                </Link>
                <div className="mt-3 flex min-w-0 items-center justify-between gap-3">
                    <div className="min-w-0 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="size-3.5" />
                            <span className="truncate">
                                Updated at {updatedLabel(project.updatedAt)}
                            </span>
                        </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                        <Tooltip>
                            <TooltipTrigger
                                render={
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        className="text-muted-foreground hover:text-foreground"
                                        onClick={onRename}
                                    />
                                }
                            >
                                <Pencil />
                                <span className="sr-only">Rename project</span>
                            </TooltipTrigger>
                            <TooltipContent>Rename project</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                            <TooltipTrigger
                                render={
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        className="text-muted-foreground hover:text-foreground"
                                        onClick={onDuplicate}
                                    />
                                }
                            >
                                <Copy />
                                <span className="sr-only">Clone project</span>
                            </TooltipTrigger>
                            <TooltipContent>Clone project</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                            <TooltipTrigger
                                render={
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={onDelete}
                                    />
                                }
                            >
                                <Trash2 />
                                <span className="sr-only">Delete project</span>
                            </TooltipTrigger>
                            <TooltipContent>Delete project</TooltipContent>
                        </Tooltip>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
