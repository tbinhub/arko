import { agentHarnessTemplate } from "./agent-harness-template";
import { microservicesTemplate } from "./microservices-template";
import { ragTemplate } from "./rag-template";

export const diagramTemplates = [microservicesTemplate, ragTemplate, agentHarnessTemplate] as const;

export function getDiagramTemplate(templateId: string) {
    return diagramTemplates.find((template) => template.id === templateId);
}
