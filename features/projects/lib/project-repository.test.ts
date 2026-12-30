import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { arkoDatabase } from "./arko-database";
import {
    createDiagram,
    createProject,
    createProjectFromTemplate,
    deleteProject,
    duplicateProject,
    getProjectDiagrams,
    getProjectSummaries,
    renameDiagram,
    renameProject,
} from "./project-repository";

describe("project repository", () => {
    beforeEach(async () => {
        await arkoDatabase.transaction(
            "rw",
            arkoDatabase.projects,
            arkoDatabase.diagrams,
            async () => {
                await arkoDatabase.projects.clear();
                await arkoDatabase.diagrams.clear();
            },
        );
    });

    it("creates a project with its first diagram", async () => {
        const { project, document } = await createProject("Checkout platform");
        const summaries = await getProjectSummaries();

        expect(summaries).toHaveLength(1);
        expect(summaries[0]).toMatchObject({
            id: project.id,
            name: "Checkout platform",
            lastOpenedDiagramId: document.id,
        });
    });

    it("creates an editable project from a template", async () => {
        const { project, document } = await createProjectFromTemplate("microservices");

        expect(project.name).toBe("Microservices");
        expect(document.title).toBe("Microservices");
        expect(document.nodes.length).toBeGreaterThanOrEqual(10);
        expect(document.edges.some((edge) => edge.data.animation.enabled)).toBe(true);
        expect(await getProjectDiagrams(project.id)).toHaveLength(1);
    });

    it("manages diagrams and project lifecycle", async () => {
        const { project } = await createProject("Core platform");
        await createDiagram(project.id);
        await renameProject(project.id, "Commerce platform");

        const diagrams = await getProjectDiagrams(project.id);
        expect(diagrams).toHaveLength(2);
        expect(diagrams.map((diagram) => diagram.title)).toEqual([
            "Workflow diagram",
            "Workflow diagram",
        ]);

        await renameDiagram(diagrams[0]!.id, "System context");
        expect(
            (await getProjectDiagrams(project.id)).find((diagram) => diagram.id === diagrams[0]!.id)
                ?.title,
        ).toBe("System context");

        const copy = await duplicateProject(project.id);
        expect((await getProjectDiagrams(copy.id)).map((diagram) => diagram.id)).not.toEqual(
            diagrams.map((diagram) => diagram.id),
        );

        await deleteProject(project.id);
        expect(await getProjectDiagrams(project.id)).toHaveLength(0);
        expect((await getProjectSummaries()).map(({ name }) => name)).toEqual([
            "Commerce platform copy",
        ]);
    });
});
