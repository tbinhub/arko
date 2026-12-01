import Dexie, { type EntityTable } from "dexie";
import type { DiagramRecord, Project } from "@/features/projects/model/types";

class ArkoDatabase extends Dexie {
    projects!: EntityTable<Project, "id">;
    diagrams!: EntityTable<DiagramRecord, "id">;

    constructor() {
        super("arko");

        this.version(1).stores({
            projects: "&id, updatedAt",
            diagrams: "&id, projectId, updatedAt, [projectId+updatedAt]",
        });
    }
}

export const arkoDatabase = new ArkoDatabase();
