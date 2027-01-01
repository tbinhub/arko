"use client";

import { useRef, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    BookOpen,
    Compass,
    Download,
    Image as ImageIcon,
    Package,
    Redo2,
    Spline,
    Undo2,
    Upload,
} from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
import {
    exportDiagramImage,
    type DiagramImageFormat,
} from "@/features/diagram/model/export-diagram-image";
import { useOnboardingStore } from "@/features/onboarding/lib/onboarding-store";
import { importDiagram } from "@/features/projects/lib/project-repository";
import { DiagramSwitcher } from "@/features/projects/components/diagram-switcher";

function ExportOption({
    icon: Icon,
    label,
    hint,
    disabled,
    onClick,
}: {
    icon: typeof Download;
    label: string;
    hint: string;
    disabled?: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            className="flex h-9 items-center gap-2.5 rounded-md px-2 text-left text-sm transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
        >
            <Icon className="size-4 text-muted-foreground" />
            <span className="flex-1">{label}</span>
            <span className="text-xs text-muted-foreground">{hint}</span>
        </button>
    );
}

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
    const showOnboarding = useOnboardingStore((state) => state.show);
    const store = useDiagramStoreApi();
    const router = useRouter();
    const fileInput = useRef<HTMLInputElement>(null);

    const [exporting, setExporting] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const hasNodes = useDiagramStore((state) => state.document.nodes.length > 0);

    async function exportImage(format: DiagramImageFormat) {
        const document = store.getState().document;
        setExporting(true);
        try {
            // A picked part is highlighted and the picture should not show that
            store.getState().selectSequencePart(null);
            await new Promise(requestAnimationFrame);
            await exportDiagramImage(document, format, toSnakeCase(document.title) || "diagram");
            toast.success(`Exported as ${format.toUpperCase()}.`);
            setExportOpen(false);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "The export failed.");
        } finally {
            setExporting(false);
        }
    }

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
        setExportOpen(false);
    }

    async function importFile(file: File) {
        try {
            if (file.size > ARKO_FILE_MAX_BYTES) throw new Error("This file is too large.");
            const content = parseArkoFile(await file.text());
            const document = await importDiagram(projectId, content);
            toast.success(`Imported "${document.title}".`);
            router.push(`/projects/${projectId}/diagrams/${document.id}` as Route);
        } catch (error) {
            toast.error(
                error instanceof Error ? error.message : "The file could not be imported.",
                {
                    className: "whitespace-pre-line",
                    duration: 15000,
                },
            );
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
                                aria-label="Take the tour"
                                onClick={() => showOnboarding("welcome")}
                            />
                        }
                    >
                        <Compass className="size-4.5" />
                    </TooltipTrigger>
                    <TooltipContent>Take the tour</TooltipContent>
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
                <Popover open={exportOpen} onOpenChange={setExportOpen}>
                    <PopoverTrigger
                        render={
                            <Button
                                variant="outline"
                                size="default"
                                className="hidden sm:inline-flex"
                            />
                        }
                    >
                        <Download className="size-4.5" />
                        Export
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-56 gap-0.5 p-1.5">
                        <ExportOption
                            icon={Package}
                            label="Arko file"
                            hint=".arko"
                            onClick={exportDiagram}
                        />
                        <ExportOption
                            icon={ImageIcon}
                            label="PNG image"
                            hint=".png"
                            disabled={!hasNodes || exporting}
                            onClick={() => void exportImage("png")}
                        />
                        <ExportOption
                            icon={Spline}
                            label="SVG vector"
                            hint=".svg"
                            disabled={!hasNodes || exporting}
                            onClick={() => void exportImage("svg")}
                        />
                        <ExportOption
                            icon={BookOpen}
                            label="PDF document"
                            hint=".pdf"
                            disabled={!hasNodes || exporting}
                            onClick={() => void exportImage("pdf")}
                        />
                    </PopoverContent>
                </Popover>
                <Link href="/projects" className={buttonVariants({ size: "default" })}>
                    Done
                </Link>
            </div>
        </header>
    );
}
