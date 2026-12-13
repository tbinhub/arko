import type { DiagramDocument } from "@/features/diagram/model/types";

export type DiagramTemplate = {
    id: string;
    title: string;
    category: string;
    createDocument: (diagramId: string) => DiagramDocument;
};
