import { microservicesTemplate } from "./microservices-template";

export const diagramTemplates = [microservicesTemplate] as const;

export function getDiagramTemplate(templateId: string) {
    return diagramTemplates.find((template) => template.id === templateId);
}
