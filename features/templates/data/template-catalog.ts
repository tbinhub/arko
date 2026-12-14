import { awsTemplate } from "./aws-template";
import { agentHarnessTemplate } from "./agent-harness-template";
import { erdTemplate } from "./erd-template";
import { microservicesTemplate } from "./microservices-template";
import { ragTemplate } from "./rag-template";
import { umlClassTemplate } from "./uml-class-template";

export const diagramTemplates = [
    microservicesTemplate,
    ragTemplate,
    agentHarnessTemplate,
    umlClassTemplate,
    awsTemplate,
    erdTemplate,
] as const;

export function getDiagramTemplate(templateId: string) {
    return diagramTemplates.find((template) => template.id === templateId);
}
