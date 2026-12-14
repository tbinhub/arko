import { awsTemplate } from "./aws-template";
import { microservicesTemplate } from "./microservices-template";

export const diagramTemplates = [microservicesTemplate, awsTemplate] as const;

export function getDiagramTemplate(templateId: string) {
    return diagramTemplates.find((template) => template.id === templateId);
}
