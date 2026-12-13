import Dexie, { type EntityTable } from "dexie";
import type { DiagramRecord, Project } from "@/features/projects/model/types";
import type { CustomIconRecord } from "@/features/diagram/library/custom-icon.types";

class ArkoDatabase extends Dexie {
    projects!: EntityTable<Project, "id">;
    diagrams!: EntityTable<DiagramRecord, "id">;
    customIcons!: EntityTable<CustomIconRecord, "id">;

    constructor() {
        super("arko");

        this.version(1).stores({
            projects: "&id, updatedAt",
            diagrams: "&id, projectId, updatedAt, [projectId+updatedAt]",
        });
        this.version(2).stores({
            projects: "&id, updatedAt",
            diagrams: "&id, projectId, updatedAt, [projectId+updatedAt]",
            customIcons: "&id, createdAt",
        });
    }
}

export const arkoDatabase = new ArkoDatabase();
