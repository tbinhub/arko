import type { Metadata } from "next";
import { connection } from "next/server";
import { ProjectEditor } from "@/features/projects/components/project-editor";

export const metadata: Metadata = {
    title: "Editor",
    robots: { index: false, follow: false },
};

export default async function DiagramPage({
    params,
}: PageProps<"/projects/[projectId]/diagrams/[diagramId]">) {
    const { projectId, diagramId } = await params;
    await connection();

    return <ProjectEditor projectId={projectId} diagramId={diagramId} />;
}
