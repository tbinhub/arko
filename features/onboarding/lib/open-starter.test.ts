import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { arkoDatabase } from "@/features/projects/lib/arko-database";
import { createProject, deleteProject } from "@/features/projects/lib/project-repository";
import { clearPendingOnboarding, readOnboarding } from "./onboarding-storage";
import { createStarter, resolveGetStarted } from "./open-starter";

beforeEach(async () => {
    window.localStorage.clear();
    await arkoDatabase.projects.clear();
    await arkoDatabase.diagrams.clear();
});

describe("get started", () => {
    it("sends people with projects to their projects", async () => {
        await createProject("Mine");
        expect(await resolveGetStarted()).toBe("/projects");
        expect(await arkoDatabase.projects.count()).toBe(1);
    });

    it("opens the starter once and never again", async () => {
        const route = await resolveGetStarted();
        const record = readOnboarding()!;
        expect(route).toBe(`/projects/${record.projectId}/diagrams/${record.pending?.diagramId}`);
        expect(record.pending?.view).toBe("welcome");

        clearPendingOnboarding();
        expect(readOnboarding()?.pending).toBeNull();
        await deleteProject(record.projectId);
        expect(await resolveGetStarted()).toBe("/projects");
    });

    it("keeps repeated tours in one project", async () => {
        await createStarter("tour");
        await createStarter("tour");
        expect(await arkoDatabase.projects.count()).toBe(1);
        expect(await arkoDatabase.diagrams.count()).toBe(2);
    });
});
