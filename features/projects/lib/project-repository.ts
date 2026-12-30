import Dexie from "dexie";
import type { DiagramDocument, DiagramEdge } from "@/features/diagram/model/types";
import { createDiagramDocument } from "@/features/diagram/model/templates";
import { diagramSchemaVersion } from "@/features/diagram/model/types";
import { normalizeConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.factory";
import { normalizeDiagramNode } from "@/features/diagram/model/normalize-diagram-node";
import type { ArkoFileContent } from "@/features/diagram/model/arko-file";
import { getDiagramTemplate } from "@/features/templates/data/template-catalog";
import { arkoDatabase } from "./arko-database";
import {
    projectSchemaVersion,
    type DiagramRecord,
    type Project,
    type ProjectSummary,
} from "@/features/projects/model/types";

// Every new diagram starts with the same name and the user renames it when it matters
const NEW_DIAGRAM_TITLE = "Workflow diagram";

function now() {
    return new Date().toISOString();
}

function diagramRecord(projectId: string, document: DiagramDocument): DiagramRecord {
    return { ...document, projectId };
}

function normalizeDiagramDocument(document: DiagramDocument): DiagramDocument {
    const nodes = document.nodes.map(normalizeDiagramNode).filter((node) => node !== null);
    const nodeIds = new Set(nodes.map((node) => node.id));

    return {
        ...document,
        schemaVersion: diagramSchemaVersion,
        nodes,
        edges: document.edges
            .map(normalizeConnectionEdge)
            .filter((edge): edge is DiagramEdge => edge !== null)
            .filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target)),
    };
}

export function toDiagramDocument(record: DiagramRecord): DiagramDocument {
    const { projectId, ...document } = record;
    void projectId;
    return normalizeDiagramDocument(document);
}

export async function createProject(name = "Untitled project") {
    const projectId = crypto.randomUUID();
    const diagramId = crypto.randomUUID();
    const timestamp = now();
    const project: Project = {
        schemaVersion: projectSchemaVersion,
        id: projectId,
        name,
        createdAt: timestamp,
        updatedAt: timestamp,
        lastOpenedDiagramId: diagramId,
    };
    const document = {
        ...createDiagramDocument(diagramId),
        title: NEW_DIAGRAM_TITLE,
    };

    await arkoDatabase.transaction("rw", arkoDatabase.projects, arkoDatabase.diagrams, async () => {
        await arkoDatabase.projects.add(project);
        await arkoDatabase.diagrams.add(diagramRecord(projectId, document));
    });

    return { project, document };
}

export async function createProjectFromTemplate(templateId: string) {
    const template = getDiagramTemplate(templateId);
    if (!template) throw new Error("Template not found.");

    const projectId = crypto.randomUUID();
    const diagramId = crypto.randomUUID();
    const timestamp = now();
    const project: Project = {
        schemaVersion: projectSchemaVersion,
        id: projectId,
        name: template.title,
        createdAt: timestamp,
        updatedAt: timestamp,
        lastOpenedDiagramId: diagramId,
    };
    const document = normalizeDiagramDocument({
        ...template.createDocument(diagramId),
        id: diagramId,
        createdAt: timestamp,
        updatedAt: timestamp,
    });

    await arkoDatabase.transaction("rw", arkoDatabase.projects, arkoDatabase.diagrams, async () => {
        await arkoDatabase.projects.add(project);
        await arkoDatabase.diagrams.add(diagramRecord(projectId, document));
    });

    return { project, document };
}

export async function createDiagram(projectId: string) {
    const project = await arkoDatabase.projects.get(projectId);
    if (!project) throw new Error("Project not found.");

    const diagramId = crypto.randomUUID();
    const timestamp = now();
    const document = {
        ...createDiagramDocument(diagramId),
        title: NEW_DIAGRAM_TITLE,
    };

    await arkoDatabase.transaction("rw", arkoDatabase.projects, arkoDatabase.diagrams, async () => {
        await arkoDatabase.diagrams.add(diagramRecord(projectId, document));
        await arkoDatabase.projects.update(projectId, {
            updatedAt: timestamp,
            lastOpenedDiagramId: diagramId,
        });
    });

    return document;
}

export async function importDiagram(projectId: string, content: ArkoFileContent) {
    const project = await arkoDatabase.projects.get(projectId);
    if (!project) throw new Error("Project not found.");

    const diagramId = crypto.randomUUID();
    const timestamp = now();
    const document = normalizeDiagramDocument({
        ...createDiagramDocument(diagramId),
        ...content,
        id: diagramId,
        createdAt: timestamp,
        updatedAt: timestamp,
    });

    await arkoDatabase.transaction("rw", arkoDatabase.projects, arkoDatabase.diagrams, async () => {
        await arkoDatabase.diagrams.add(diagramRecord(projectId, document));
        await arkoDatabase.projects.update(projectId, {
            updatedAt: timestamp,
            lastOpenedDiagramId: diagramId,
        });
    });

    return document;
}

export async function saveDiagram(projectId: string, document: DiagramDocument) {
    const timestamp = now();
    const nextDocument = normalizeDiagramDocument({ ...document, updatedAt: timestamp });

    await arkoDatabase.transaction("rw", arkoDatabase.projects, arkoDatabase.diagrams, async () => {
        // A diagram deleted while its editor is still open must not be written back.
        if (!(await arkoDatabase.diagrams.get(document.id))) return;
        await arkoDatabase.diagrams.put(diagramRecord(projectId, nextDocument));
        await arkoDatabase.projects.update(projectId, {
            updatedAt: timestamp,
            lastOpenedDiagramId: document.id,
        });
    });
}

export async function markDiagramOpened(projectId: string, diagramId: string) {
    await arkoDatabase.projects.update(projectId, {
        lastOpenedDiagramId: diagramId,
        updatedAt: now(),
    });
}

export async function renameProject(projectId: string, name: string) {
    await arkoDatabase.projects.update(projectId, { name: name.trim(), updatedAt: now() });
}

export async function renameDiagram(diagramId: string, title: string) {
    const diagram = await arkoDatabase.diagrams.get(diagramId);
    if (!diagram) throw new Error("Diagram not found.");

    const timestamp = now();
    await arkoDatabase.transaction("rw", arkoDatabase.projects, arkoDatabase.diagrams, async () => {
        await arkoDatabase.diagrams.update(diagramId, {
            title: title.trim(),
            updatedAt: timestamp,
        });
        await arkoDatabase.projects.update(diagram.projectId, { updatedAt: timestamp });
    });
}

/** Deletes one diagram and returns the id of the diagram to show next (null if it was the last). */
export async function deleteDiagram(projectId: string, diagramId: string) {
    return arkoDatabase.transaction(
        "rw",
        arkoDatabase.projects,
        arkoDatabase.diagrams,
        async () => {
            const diagrams = await arkoDatabase.diagrams
                .where("projectId")
                .equals(projectId)
                .toArray();
            const remaining = diagrams
                .filter((diagram) => diagram.id !== diagramId)
                .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
            if (remaining.length === 0) return null;

            await arkoDatabase.diagrams.delete(diagramId);
            const project = await arkoDatabase.projects.get(projectId);
            if (project?.lastOpenedDiagramId === diagramId) {
                await arkoDatabase.projects.update(projectId, {
                    lastOpenedDiagramId: remaining[0].id,
                    updatedAt: now(),
                });
            }
            return remaining[0].id;
        },
    );
}

export async function duplicateProject(projectId: string) {
    const source = await arkoDatabase.projects.get(projectId);
    const diagrams = await arkoDatabase.diagrams.where("projectId").equals(projectId).toArray();
    if (!source) throw new Error("Project not found.");

    const nextProjectId = crypto.randomUUID();
    const timestamp = now();
    const idMap = new Map(diagrams.map((diagram) => [diagram.id, crypto.randomUUID()]));
    const copies = diagrams.map((diagram) => ({
        ...diagram,
        id: idMap.get(diagram.id)!,
        projectId: nextProjectId,
        createdAt: timestamp,
        updatedAt: timestamp,
    }));
    const project: Project = {
        ...source,
        id: nextProjectId,
        name: `${source.name} copy`,
        createdAt: timestamp,
        updatedAt: timestamp,
        lastOpenedDiagramId: source.lastOpenedDiagramId
            ? (idMap.get(source.lastOpenedDiagramId) ?? copies[0]?.id ?? null)
            : (copies[0]?.id ?? null),
    };

    await arkoDatabase.transaction("rw", arkoDatabase.projects, arkoDatabase.diagrams, async () => {
        await arkoDatabase.projects.add(project);
        if (copies.length) await arkoDatabase.diagrams.bulkAdd(copies);
    });

    return project;
}

export async function deleteProject(projectId: string) {
    await arkoDatabase.transaction("rw", arkoDatabase.projects, arkoDatabase.diagrams, async () => {
        await arkoDatabase.diagrams.where("projectId").equals(projectId).delete();
        await arkoDatabase.projects.delete(projectId);
    });
}

export async function getProjectSummaries(): Promise<ProjectSummary[]> {
    const projects = await arkoDatabase.projects.orderBy("updatedAt").reverse().toArray();

    // The index hands over the newest diagram of each project so the others are never loaded
    return Promise.all(
        projects.map(async (project) => ({
            ...project,
            previewDiagram:
                (await arkoDatabase.diagrams
                    .where("[projectId+updatedAt]")
                    .between([project.id, Dexie.minKey], [project.id, Dexie.maxKey])
                    .last()) ?? null,
        })),
    );
}

export function getProject(projectId: string) {
    return arkoDatabase.projects.get(projectId);
}

export function getDiagram(diagramId: string) {
    return arkoDatabase.diagrams.get(diagramId);
}

export function getProjectDiagrams(projectId: string) {
    return arkoDatabase.diagrams.where("projectId").equals(projectId).sortBy("updatedAt");
}

/** Creates a project named after the diagram and puts the diagram in it, for diagrams that arrive from a link. */
export async function createProjectFromContent(content: ArkoFileContent) {
    const projectId = crypto.randomUUID();
    const diagramId = crypto.randomUUID();
    const timestamp = now();
    const project: Project = {
        schemaVersion: projectSchemaVersion,
        id: projectId,
        name: content.title,
        createdAt: timestamp,
        updatedAt: timestamp,
        lastOpenedDiagramId: diagramId,
    };
    const document = normalizeDiagramDocument({
        ...createDiagramDocument(diagramId),
        ...content,
        id: diagramId,
        createdAt: timestamp,
        updatedAt: timestamp,
    });

    await arkoDatabase.transaction("rw", arkoDatabase.projects, arkoDatabase.diagrams, async () => {
        await arkoDatabase.projects.add(project);
        await arkoDatabase.diagrams.add(diagramRecord(projectId, document));
    });

    return { project, document };
}
