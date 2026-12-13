import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { diagramTemplates, getDiagramTemplate } from "@/features/templates/data/template-catalog";
import { TemplateViewer } from "@/features/templates/components/template-viewer";

type TemplatePageProps = {
    params: Promise<{ templateId: string }>;
};

export function generateStaticParams() {
    return diagramTemplates.map((template) => ({ templateId: template.id }));
}

export async function generateMetadata({ params }: TemplatePageProps): Promise<Metadata> {
    const { templateId } = await params;
    const template = getDiagramTemplate(templateId);
    if (!template) return {};

    return {
        title: template.title,
        description: `Preview the ${template.title} template in Arko.`,
    };
}

export default async function TemplatePage({ params }: TemplatePageProps) {
    const { templateId } = await params;
    const template = getDiagramTemplate(templateId);
    if (!template) notFound();

    return (
        <TemplateViewer
            template={template}
            document={template.createDocument(`template-preview-${template.id}`)}
        />
    );
}
