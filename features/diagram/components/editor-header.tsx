"use client";

import { useRef } from "react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, LayoutGrid, Redo2, Undo2, Upload } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
    useDiagramStore,
    useDiagramStoreApi,
} from "@/features/diagram/store/diagram-store-provider";
import { Separator } from "@/components/ui/separator";
import {
    ARKO_FILE_EXTENSION,
    ARKO_FILE_MAX_BYTES,
    parseArkoFile,
    serializeArkoFile,
} from "@/features/diagram/model/arko-file";
import { getAutoLayoutScope } from "@/features/diagram/model/auto-layout";
import { importDiagram } from "@/features/projects/lib/project-repository";
import { DiagramSwitcher } from "@/features/projects/components/diagram-switcher";

/** "Software Architecture" -> "software_architecture" (accents stripped, lowercase). */
function toSnakeCase(value: string) {
    return value
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/đ/gi, "d")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
}

export function EditorHeader({ projectId, diagramId }: { projectId: string; diagramId: string }) {
    const title = useDiagramStore((state) => state.document.title);
    const setTitle = useDiagramStore((state) => state.setTitle);
    const undo = useDiagramStore((state) => state.undo);
    const redo = useDiagramStore((state) => state.redo);
    const canUndo = useDiagramStore((state) => state.past.length > 0);
    const canRedo = useDiagramStore((state) => state.future.length > 0);
    const store = useDiagramStoreApi();
    const autoLayout = useDiagramStore((state) => state.autoLayout);
    const layoutsSelection = useDiagramStore(
        (state) => getAutoLayoutScope(state.document.nodes, state.selectedNodeIds) !== null,
    );
    const canAutoLayout = useDiagramStore((state) => state.document.nodes.length >= 2);
    const router = useRouter();
    const fileInput = useRef<HTMLInputElement>(null);

    function exportDiagram() {
        const document = store.getState().document;
        const name = toSnakeCase(document.title) || "diagram";
        const url = URL.createObjectURL(
            new Blob([serializeArkoFile(document)], { type: "application/json" }),
        );
        const link = window.document.createElement("a");
        link.href = url;
        link.download = `${name}${ARKO_FILE_EXTENSION}`;
        link.click();
        URL.revokeObjectURL(url);
        toast.success("Diagram exported.");
    }

    async function importFile(file: File) {
        try {
            if (file.size > ARKO_FILE_MAX_BYTES) throw new Error("This file is too large.");
            const content = parseArkoFile(await file.text());
            const document = await importDiagram(projectId, content);
            toast.success(`Imported "${document.title}".`);
            router.push(`/projects/${projectId}/diagrams/${document.id}` as Route);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "The file could not be imported.");
        }
    }

    return (
        <header className="flex h-14 shrink-0 items-center border-b bg-background px-3">
            <div className="flex min-w-0 flex-1 items-center gap-2">
                <BrandMark compact className="p-1 hover:bg-muted" />

                <Separator orientation="vertical" className="mx-1 h-6! w-px! shrink-0 bg-border" />
                <DiagramSwitcher
                    projectId={projectId}
                    diagramId={diagramId}
                    currentTitle={title}
                    onRename={setTitle}
                />
            </div>
            <div className="flex items-center gap-1">
                <div className="hidden items-center gap-1 sm:flex">
                    <Tooltip>
                        <TooltipTrigger
                            render={
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    disabled={!canUndo}
                                    onClick={undo}
                                />
                            }
                        >
                            <Undo2 className="size-4.5" />
                            <span className="sr-only">Undo</span>
                        </TooltipTrigger>
                        <TooltipContent>Undo</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger
                            render={
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    disabled={!canRedo}
                                    onClick={redo}
                                />
                            }
                        >
                            <Redo2 className="size-4.5" />
                            <span className="sr-only">Redo</span>
                        </TooltipTrigger>
                        <TooltipContent>Redo</TooltipContent>
                    </Tooltip>
                </div>
                <Separator orientation="vertical" className="mx-2 h-5! w-px! shrink-0 bg-border" />
                <Tooltip>
                    <TooltipTrigger
                        render={
                            <Button
                                variant="ghost"
                                size="icon"
                                className="hidden sm:inline-flex"
                                disabled={!canAutoLayout}
                                aria-label="Auto layout"
                                onClick={autoLayout}
                            />
                        }
                    >
                        <LayoutGrid className="size-4.5" />
                    </TooltipTrigger>
                    <TooltipContent>
                        {layoutsSelection ? "Auto layout selection" : "Auto layout"}
                    </TooltipContent>
                </Tooltip>
                <ThemeToggle />
                <input
                    ref={fileInput}
                    type="file"
                    accept={ARKO_FILE_EXTENSION}
                    className="hidden"
                    aria-label="Import Arko file"
                    onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        event.currentTarget.value = "";
                        if (file) void importFile(file);
                    }}
                />
                <Button
                    variant="outline"
                    size="default"
                    className="hidden sm:inline-flex"
                    onClick={() => fileInput.current?.click()}
                >
                    <Upload className="size-4.5" />
                    Import
                </Button>
                <Button
                    variant="outline"
                    size="default"
                    className="hidden sm:inline-flex"
                    onClick={exportDiagram}
                >
                    <Download className="size-4.5" />
                    Export
                </Button>
                <Link href="/projects" className={buttonVariants({ size: "default" })}>
                    Done
                </Link>
            </div>
        </header>
    );
}
