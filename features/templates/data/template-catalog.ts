import { awsTemplate } from "./aws-template";
import { gcpTemplate } from "./gcp-template";
import { microservicesTemplate } from "./microservices-template";

export const diagramTemplates = [microservicesTemplate, awsTemplate, gcpTemplate] as const;

export function getDiagramTemplate(templateId: string) {
    return diagramTemplates.find((template) => template.id === templateId);
}
