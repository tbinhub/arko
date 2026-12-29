"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { useEffect, useRef, useState } from "react";
import { ARKO_FILE_MAX_BYTES, parseArkoFile } from "@/features/diagram/model/arko-file";
import { createProjectFromContent } from "@/features/projects/lib/project-repository";
import { decodeLinkPayload } from "./link-client";

// Opens a diagram that an agent made: the link holds the spec after the hash
export function ImportFromLink() {
    const router = useRouter();
    const started = useRef(false);
    const [problem, setProblem] = useState<string | null>(null);

    useEffect(() => {
        if (started.current) return;
        started.current = true;
        (async () => {
            try {
                const text = await decodeLinkPayload(window.location.hash, ARKO_FILE_MAX_BYTES);
                if (!text) throw new Error("This link has no diagram in it.");
                const { project, document } = await createProjectFromContent(parseArkoFile(text));
                router.replace(`/projects/${project.id}/diagrams/${document.id}` as Route);
            } catch (error) {
                setProblem(
                    error instanceof Error ? error.message : "The diagram could not be opened.",
                );
            }
        })();
    }, [router]);

    return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
            {problem ? (
                <>
                    <p className="max-w-lg whitespace-pre-line text-sm text-destructive">
                        {problem}
                    </p>
                    <Link href="/projects" className="text-sm underline underline-offset-4">
                        Go to projects
                    </Link>
                </>
            ) : (
                <p className="text-sm text-muted-foreground">Opening your diagram…</p>
            )}
        </main>
    );
}
