import type { Route } from "next";
import { arkoDatabase } from "@/features/projects/lib/arko-database";
import {
    createProjectFromContent,
    getProject,
    importDiagram,
} from "@/features/projects/lib/project-repository";
import { createStarterContent } from "@/features/onboarding/model/starter-diagram";
import { readOnboarding, writeOnboarding } from "./onboarding-storage";

/** Makes a fresh starter diagram and returns where to find it. */
export async function createStarter(view: "welcome" | "tour"): Promise<Route> {
    const content = createStarterContent();
    const previous = readOnboarding();
    const project = previous ? await getProject(previous.projectId) : undefined;

    // Taking the tour again adds a diagram to the same project instead of another project
    if (project) {
        const document = await importDiagram(project.id, content);
        writeOnboarding({ projectId: project.id, pending: { diagramId: document.id, view } });
        return `/projects/${project.id}/diagrams/${document.id}` as Route;
    }

    const created = await createProjectFromContent(content);
    writeOnboarding({
        projectId: created.project.id,
        pending: { diagramId: created.document.id, view },
    });
    return `/projects/${created.project.id}/diagrams/${created.document.id}` as Route;
}

/** The first visit opens the starter and every later visit opens the projects. */
export async function resolveGetStarted(): Promise<Route> {
    if (readOnboarding() || (await arkoDatabase.projects.count()) > 0) return "/projects";
    return createStarter("welcome");
}
