import type { Metadata } from "next";
import { ImportFromLink } from "@/features/mcp/import-from-link";

export const metadata: Metadata = {
    title: "Opening diagram",
    robots: { index: false, follow: false },
};

export default function ImportPage() {
    return <ImportFromLink />;
}
