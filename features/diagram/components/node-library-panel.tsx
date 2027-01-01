"use client";

import {
    ARKO_SEQUENCE_DRAG_TYPE,
    STARTER_SEQUENCE_SIZE,
} from "@/features/diagram/nodes/sequence/sequence-node.constants";
import Image from "next/image";
import { createElement, useDeferredValue, useMemo, useState } from "react";
import {
    ArrowRightLeft,
    ChevronsDown,
    ChevronsUp,
    Code2,
    ImageUp,
    LoaderCircle,
    PanelLeftClose,
    Search,
    Upload,
    SquareDashed,
} from "lucide-react";
import { useReactFlow } from "@xyflow/react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { cn } from "cn";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
    ARKO_NODE_DATA_DRAG_TYPE,
    ARKO_NODE_DRAG_TYPE,
    createCustomIconLibraryItem,
    nodeLibraryGroups,
    type NodeLibraryGroup,
    type NodeLibraryItem,
} from "@/features/diagram/library/node-library";
import {
    getCustomIcons,
    importCustomIcon,
    importCustomSvg,
} from "@/features/diagram/library/custom-icon-repository";
import { ShapeGlyph } from "@/features/diagram/nodes/shape/shape-glyph";
import {
    ARKO_SHAPE_DRAG_TYPE,
    shapeKindDefinitions,
    advancedShapeKinds,
    basicShapeKinds,
    type ShapeKind,
} from "@/features/diagram/nodes/shape/shape-node.constants";
import {
    ARKO_FRAME_DRAG_TYPE,
    FRAME_SIZE,
} from "@/features/diagram/nodes/group/group-node.constants";
import { isBrandedComponentIconName } from "@/features/diagram/nodes/component/component-icon-names";
import { getComponentIcon } from "@/features/diagram/nodes/component/component-node-icons";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { EditorPanelHeader } from "./editor-panel-header";
import { getRecommendedComponentNodeDimensions } from "@/features/diagram/nodes/component/component-node-sizing";

function LibraryItem({ item }: { item: NodeLibraryItem }) {
    const addComponentNode = useDiagramStore((state) => state.addComponentNode);
    const { screenToFlowPosition } = useReactFlow();

    function addAtCanvasCenter() {
        const position = screenToFlowPosition({
            x: window.innerWidth / 2,
            y: window.innerHeight / 2,
        });
        const data = item.createData();
        const { width, height } = getRecommendedComponentNodeDimensions(data);
        addComponentNode(data, { x: position.x - width / 2, y: position.y - height / 2 });
    }

    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <div
                        role="button"
                        tabIndex={0}
                        draggable
                        data-onboarding={`library-${item.id}`}
                        aria-label={`Add ${item.label}`}
                        className="group flex aspect-square min-w-0 cursor-grab touch-none flex-col items-center justify-center gap-2 rounded-lg border bg-background p-2 text-center shadow-xs select-none transition-[border-color,box-shadow,background-color] duration-150 hover:border-foreground/20 hover:bg-accent/50 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none active:cursor-grabbing active:bg-accent"
                        onClick={addAtCanvasCenter}
                        onDragStart={(event) => {
                            const data = item.createData();
                            event.dataTransfer.effectAllowed = "copy";
                            event.dataTransfer.setData(ARKO_NODE_DRAG_TYPE, item.id);
                            event.dataTransfer.setData(
                                ARKO_NODE_DATA_DRAG_TYPE,
                                JSON.stringify(data),
                            );
                            event.dataTransfer.setData("text/plain", item.id);
                        }}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                addAtCanvasCenter();
                            }
                        }}
                    />
                }
            >
                {item.customIcon ? (
                    <Image
                        unoptimized
                        src={item.customIcon.dataUrl}
                        alt=""
                        width={28}
                        height={28}
                        draggable={false}
                        className="pointer-events-none size-7 object-contain"
                    />
                ) : (
                    createElement(getComponentIcon(item.iconName), {
                        className: cn(
                            "pointer-events-none text-muted-foreground transition-colors group-hover:text-foreground",
                            isBrandedComponentIconName(item.iconName) ? "size-6" : "size-5",
                        ),
                        strokeWidth: 1.8,
                    })
                )}
                <span className="pointer-events-none block w-full truncate text-xs leading-tight font-medium">
                    {item.label}
                </span>
            </TooltipTrigger>
            <TooltipContent side="top">{item.label}</TooltipContent>
        </Tooltip>
    );
}

function SequenceLibraryItem() {
    const addSequenceNode = useDiagramStore((state) => state.addSequenceNode);
    const { screenToFlowPosition } = useReactFlow();

    function addAtCanvasCenter() {
        const position = screenToFlowPosition({
            x: window.innerWidth / 2,
            y: window.innerHeight / 2,
        });
        addSequenceNode({
            x: position.x - STARTER_SEQUENCE_SIZE.width / 2,
            y: position.y - STARTER_SEQUENCE_SIZE.height / 2,
        });
    }

    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <div
                        role="button"
                        tabIndex={0}
                        draggable
                        aria-label="Add Sequence"
                        className="group flex aspect-square min-w-0 cursor-grab touch-none flex-col items-center justify-center gap-2 rounded-lg border bg-background p-2 text-center shadow-xs select-none transition-[border-color,box-shadow,background-color] duration-150 hover:border-foreground/20 hover:bg-accent/50 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none active:cursor-grabbing active:bg-accent"
                        onClick={addAtCanvasCenter}
                        onDragStart={(event) => {
                            event.dataTransfer.effectAllowed = "copy";
                            event.dataTransfer.setData(ARKO_SEQUENCE_DRAG_TYPE, "sequence");
                            event.dataTransfer.setData("text/plain", ARKO_SEQUENCE_DRAG_TYPE);
                        }}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                addAtCanvasCenter();
                            }
                        }}
                    />
                }
            >
                <ArrowRightLeft className="pointer-events-none size-6 text-muted-foreground transition-colors group-hover:text-foreground" />
                <span className="pointer-events-none block w-full truncate text-xs leading-tight font-medium">
                    Sequence
                </span>
            </TooltipTrigger>
            <TooltipContent side="top">Sequence</TooltipContent>
        </Tooltip>
    );
}

function ShapeLibraryItem({ kind }: { kind: ShapeKind }) {
    const addShapeNode = useDiagramStore((state) => state.addShapeNode);
    const { screenToFlowPosition } = useReactFlow();
    const { label, width, height } = shapeKindDefinitions[kind];

    function addAtCanvasCenter() {
        const position = screenToFlowPosition({
            x: window.innerWidth / 2,
            y: window.innerHeight / 2,
        });
        addShapeNode(kind, { x: position.x - width / 2, y: position.y - height / 2 });
    }

    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <div
                        role="button"
                        tabIndex={0}
                        draggable
                        aria-label={`Add ${label}${kind === "queue" ? " shape" : ""}`}
                        className="group flex aspect-square min-w-0 cursor-grab touch-none flex-col items-center justify-center gap-2 rounded-lg border bg-background p-2 text-center shadow-xs select-none transition-[border-color,box-shadow,background-color] duration-150 hover:border-foreground/20 hover:bg-accent/50 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none active:cursor-grabbing active:bg-accent"
                        onClick={addAtCanvasCenter}
                        onDragStart={(event) => {
                            event.dataTransfer.effectAllowed = "copy";
                            event.dataTransfer.setData(ARKO_SHAPE_DRAG_TYPE, kind);
                            event.dataTransfer.setData(
                                "text/plain",
                                `${ARKO_SHAPE_DRAG_TYPE}:${kind}`,
                            );
                        }}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                addAtCanvasCenter();
                            }
                        }}
                    />
                }
            >
                <ShapeGlyph
                    kind={kind}
                    className="pointer-events-none size-6 text-muted-foreground transition-colors group-hover:text-foreground"
                />
                <span className="pointer-events-none block w-full truncate text-xs leading-tight font-medium">
                    {label}
                </span>
            </TooltipTrigger>
            <TooltipContent side="top">{label}</TooltipContent>
        </Tooltip>
    );
}

function FrameLibraryItem() {
    const addFrameNode = useDiagramStore((state) => state.addFrameNode);
    const { screenToFlowPosition } = useReactFlow();

    function addAtCanvasCenter() {
        const position = screenToFlowPosition({
            x: window.innerWidth / 2,
            y: window.innerHeight / 2,
        });
        addFrameNode({
            x: position.x - FRAME_SIZE.width / 2,
            y: position.y - FRAME_SIZE.height / 2,
        });
    }

    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <div
                        role="button"
                        tabIndex={0}
                        draggable
                        aria-label="Add Frame"
                        className="group flex aspect-square min-w-0 cursor-grab touch-none flex-col items-center justify-center gap-2 rounded-lg border bg-background p-2 text-center shadow-xs select-none transition-[border-color,box-shadow,background-color] duration-150 hover:border-foreground/20 hover:bg-accent/50 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none active:cursor-grabbing active:bg-accent"
                        onClick={addAtCanvasCenter}
                        onDragStart={(event) => {
                            event.dataTransfer.effectAllowed = "copy";
                            event.dataTransfer.setData(ARKO_FRAME_DRAG_TYPE, "frame");
                            event.dataTransfer.setData("text/plain", ARKO_FRAME_DRAG_TYPE);
                        }}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                addAtCanvasCenter();
                            }
                        }}
                    />
                }
            >
                <SquareDashed className="pointer-events-none size-6 text-muted-foreground transition-colors group-hover:text-foreground" />
                <span className="pointer-events-none block w-full truncate text-xs leading-tight font-medium">
                    Frame
                </span>
            </TooltipTrigger>
            <TooltipContent side="top">Frame</TooltipContent>
        </Tooltip>
    );
}

type IconImportSource = "svg" | "upload";

function ImportIconDialog({
    open,
    onOpenChange,
    onImported,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onImported: () => void;
}) {
    const [source, setSource] = useState<IconImportSource>("svg");
    const [name, setName] = useState("");
    const [svg, setSvg] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [isImporting, setIsImporting] = useState(false);

    function reset() {
        setSource("svg");
        setName("");
        setSvg("");
        setFile(null);
    }

    function handleOpenChange(nextOpen: boolean) {
        if (isImporting) return;
        onOpenChange(nextOpen);
        if (!nextOpen) reset();
    }

    async function handleImport() {
        setIsImporting(true);
        try {
            let icon;
            if (source === "svg") {
                icon = await importCustomSvg(name, svg);
            } else {
                if (!file) throw new Error("Choose an SVG or image file.");
                icon = await importCustomIcon(file);
            }
            toast.success(`Added “${icon.name}” to User.`);
            onImported();
            onOpenChange(false);
            reset();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "The icon could not be added.");
        } finally {
            setIsImporting(false);
        }
    }

    const canImport = source === "svg" ? Boolean(name.trim() && svg.trim()) : Boolean(file);

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Add an icon</DialogTitle>
                    <DialogDescription>
                        Use SVG markup or upload an SVG, PNG, JPEG, or WebP file.
                    </DialogDescription>
                </DialogHeader>
                <Tabs
                    value={source}
                    onValueChange={(value) => setSource(value as IconImportSource)}
                    className="gap-4"
                >
                    <TabsList className="grid h-10 w-full grid-cols-2">
                        <TabsTrigger value="svg">
                            <Code2 />
                            Use SVG
                        </TabsTrigger>
                        <TabsTrigger value="upload">
                            <Upload />
                            Upload file
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="svg" className="grid gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="custom-icon-name">Icon name</Label>
                            <Input
                                id="custom-icon-name"
                                value={name}
                                maxLength={80}
                                placeholder="e.g. icon"
                                onChange={(event) => setName(event.currentTarget.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="custom-icon-svg">SVG markup</Label>
                            <Textarea
                                id="custom-icon-svg"
                                value={svg}
                                aria-label="SVG markup"
                                placeholder={'<svg viewBox="0 0 24 24">...</svg>'}
                                className="h-48 min-h-48 max-h-48 resize-none overflow-y-auto font-mono text-xs field-sizing-fixed"
                                spellCheck={false}
                                onChange={(event) => setSvg(event.currentTarget.value)}
                            />
                        </div>
                    </TabsContent>
                    <TabsContent value="upload" className="grid gap-2">
                        <Label htmlFor="custom-icon-file">Icon file</Label>
                        <Input
                            id="custom-icon-file"
                            type="file"
                            accept=".svg,.png,.jpg,.jpeg,.webp,image/svg+xml,image/png,image/jpeg,image/webp"
                            aria-label="Import icon file"
                            onChange={(event) => setFile(event.currentTarget.files?.[0] ?? null)}
                        />
                        <p className="text-xs text-muted-foreground">
                            SVG, PNG, JPEG, or WebP. Maximum file size: 1 MB.
                        </p>
                    </TabsContent>
                </Tabs>
                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isImporting}
                        onClick={() => handleOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        disabled={!canImport || isImporting}
                        onClick={handleImport}
                    >
                        {isImporting && <LoaderCircle className="animate-spin" />}
                        Add icon
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export function NodeLibraryPanel({ onHide }: { onHide: () => void }) {
    const [query, setQuery] = useState("");
    const [openGroups, setOpenGroups] = useState<string[]>([
        "shapes",
        "service",
        "advance",
        "user",
    ]);
    const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
    const customIcons = useLiveQuery(getCustomIcons, [], []);
    const deferredQuery = useDeferredValue(query.trim().toLowerCase());
    const libraryGroups = useMemo<readonly NodeLibraryGroup[]>(() => {
        if (!customIcons.length) return nodeLibraryGroups;
        const customGroup: NodeLibraryGroup = {
            id: "user",
            label: "User",
            items: customIcons.map(createCustomIconLibraryItem),
        };
        return [nodeLibraryGroups[0], customGroup, ...nodeLibraryGroups.slice(1)];
    }, [customIcons]);
    const matches = (label: string) => label.toLowerCase().includes(deferredQuery);
    const matchesShape = (kind: ShapeKind) => matches(shapeKindDefinitions[kind].label);
    const groups = libraryGroups
        .map((group) => ({
            ...group,
            items: group.items.filter((item) => matches(item.label)),
            shapes: group.id === "advance" ? advancedShapeKinds.filter(matchesShape) : [],
            sequence: group.id === "advance" && matches("Sequence"),
            frame: group.id === "advance" && matches("Frame"),
        }))
        .filter(
            (group) => group.items.length || group.shapes.length || group.sequence || group.frame,
        );
    const shapes = basicShapeKinds.filter(matchesShape);
    const visibleGroupIds = [
        ...(shapes.length ? ["shapes"] : []),
        ...groups.map((group) => group.id),
    ];
    const visibleOpenGroups = deferredQuery ? visibleGroupIds : openGroups;

    return (
        <aside className="m-3 flex h-[calc(100%-1.5rem)] min-w-0 flex-col overflow-hidden rounded-xl border bg-sidebar text-sidebar-foreground shadow-md">
            <div className="border-b">
                <EditorPanelHeader
                    title="Arko Library"
                    actions={
                        <>
                            <ImportIconDialog
                                open={isImportDialogOpen}
                                onOpenChange={setIsImportDialogOpen}
                                onImported={() =>
                                    setOpenGroups((current) =>
                                        current.includes("user") ? current : ["user", ...current],
                                    )
                                }
                            />
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Import custom icon"
                                            onClick={() => setIsImportDialogOpen(true)}
                                        />
                                    }
                                >
                                    <ImageUp />
                                </TooltipTrigger>
                                <TooltipContent>Import SVG or image</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Expand all groups"
                                            onClick={() =>
                                                setOpenGroups([
                                                    "shapes",
                                                    ...libraryGroups.map((group) => group.id),
                                                ])
                                            }
                                        />
                                    }
                                >
                                    <ChevronsDown />
                                </TooltipTrigger>
                                <TooltipContent>Expand all</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Collapse all groups"
                                            onClick={() => setOpenGroups([])}
                                        />
                                    }
                                >
                                    <ChevronsUp />
                                </TooltipTrigger>
                                <TooltipContent>Collapse all</TooltipContent>
                            </Tooltip>
                            <Separator orientation="vertical" className="mx-1 h-4! self-center!" />
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label="Hide component library"
                                            onClick={onHide}
                                        />
                                    }
                                >
                                    <PanelLeftClose />
                                </TooltipTrigger>
                                <TooltipContent>Hide panel</TooltipContent>
                            </Tooltip>
                        </>
                    }
                />
            </div>
            <div className="p-3">
                <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={query}
                        aria-label="Search nodes"
                        placeholder="Search nodes..."
                        className="bg-background pl-8 text-sm"
                        onChange={(event) => setQuery(event.currentTarget.value)}
                    />
                </div>
            </div>
            <ScrollArea className="min-h-0 flex-1">
                <div className="p-3">
                    {groups.length || shapes.length ? (
                        <Accordion
                            value={visibleOpenGroups}
                            onValueChange={(value) => {
                                if (!deferredQuery) setOpenGroups(value);
                            }}
                            multiple
                        >
                            {shapes.length ? (
                                <AccordionItem value="shapes" className="border-0">
                                    <AccordionTrigger className="px-1 py-2.5 text-xs font-semibold tracking-wide uppercase hover:no-underline">
                                        Shapes
                                    </AccordionTrigger>
                                    <AccordionContent className="grid grid-cols-[repeat(auto-fill,4.6875rem)] justify-between gap-2 px-0.5 pb-3">
                                        {shapes.map((kind) => (
                                            <ShapeLibraryItem key={kind} kind={kind} />
                                        ))}
                                    </AccordionContent>
                                </AccordionItem>
                            ) : null}
                            {groups.map((group) => (
                                <AccordionItem key={group.id} value={group.id} className="border-0">
                                    <AccordionTrigger
                                        data-onboarding={`library-group-${group.id}`}
                                        className="px-1 py-2.5 text-xs font-semibold tracking-wide uppercase hover:no-underline"
                                    >
                                        {group.label}
                                    </AccordionTrigger>
                                    <AccordionContent className="grid grid-cols-[repeat(auto-fill,4.6875rem)] justify-between gap-2 px-0.5 pb-3">
                                        {group.items.map((item) => (
                                            <LibraryItem key={item.id} item={item} />
                                        ))}
                                        {group.shapes.map((kind) => (
                                            <ShapeLibraryItem key={kind} kind={kind} />
                                        ))}
                                        {group.sequence ? <SequenceLibraryItem /> : null}
                                        {group.frame ? <FrameLibraryItem /> : null}
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    ) : (
                        <div className="py-10 text-center text-sm text-muted-foreground">
                            No nodes found.
                        </div>
                    )}
                </div>
            </ScrollArea>
        </aside>
    );
}
