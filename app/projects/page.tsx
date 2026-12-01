import type { Metadata } from "next";
import { ProjectsScreen } from "@/features/projects/components/projects-screen";

export const metadata: Metadata = {
    title: "Projects",
    robots: { index: false, follow: false },
};

export default function ProjectsPage() {
    return <ProjectsScreen />;
}
