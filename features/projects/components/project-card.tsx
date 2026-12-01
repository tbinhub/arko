"use client";

import type { Route } from "next";
import Link from "next/link";
import { Copy, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DiagramPreview } from "@/features/workspace/components/diagram-preview";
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
                    <DiagramPreview
                        accent="blue"
                        density={project.previewDiagram?.nodes.length ? "simple" : "empty"}
                    />
                </div>
            </Link>
            <CardContent className="flex items-start justify-between gap-3 px-4 pt-4 pb-3">
                <Link
                    href={href}
                    className="min-w-0 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                    <h2 className="truncate font-medium">{project.name}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {project.diagramCount} {project.diagramCount === 1 ? "diagram" : "diagrams"}
                    </p>
                </Link>
                <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
                        <MoreHorizontal />
                        <span className="sr-only">Project actions</span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-40">
                        <DropdownMenuItem onClick={onRename}>
                            <Pencil />
                            Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={onDuplicate}>
                            <Copy />
                            Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={onDelete}>
                            <Trash2 />
                            Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </CardContent>
        </Card>
    );
}
