import type { Metadata } from "next";
import { connection } from "next/server";
import { ProjectEntry } from "@/features/projects/components/project-entry";

export const metadata: Metadata = {
    title: "Project",
    robots: { index: false, follow: false },
};

export default async function ProjectPage({ params }: PageProps<"/projects/[projectId]">) {
    const { projectId } = await params;
    await connection();

    return <ProjectEntry projectId={projectId} />;
}
