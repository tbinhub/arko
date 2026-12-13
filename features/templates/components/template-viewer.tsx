import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/theme-toggle";
import type { DiagramDocument } from "@/features/diagram/model/types";
import type { DiagramTemplate } from "@/features/templates/model/types";
import { cn } from "@/lib/utils";
import { ReadOnlyDiagram } from "./read-only-diagram";
import { UseTemplateButton } from "./use-template-button";

export function TemplateViewer({
    template,
    document,
}: {
    template: DiagramTemplate;
    document: DiagramDocument;
}) {
    return (
        <main className="flex h-dvh flex-col overflow-hidden bg-background">
            <header className="flex h-14 shrink-0 items-center border-b bg-background px-3">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                    <BrandMark compact className="shrink-0 p-1 hover:bg-muted" />
                    <Separator orientation="vertical" className="mx-1 h-6! w-px! shrink-0" />
                    <div className="flex min-w-0 items-center gap-1">
                        <Link
                            href="/#templates"
                            className={cn(
                                buttonVariants({ variant: "ghost", size: "sm" }),
                                "shrink-0 text-muted-foreground",
                            )}
                        >
                            <ArrowLeft />
                            Templates
                        </Link>
                        <Separator orientation="vertical" className="mx-1 h-5! w-px! shrink-0" />
                        <span className="truncate px-2 text-sm font-semibold">
                            {template.title}
                        </span>
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    <ThemeToggle />
                    <UseTemplateButton templateId={template.id} />
                </div>
            </header>
            <div className="min-h-0 flex-1 bg-muted/15">
                <ReadOnlyDiagram document={document} label={`${template.title} template preview`} />
            </div>
        </main>
    );
}
