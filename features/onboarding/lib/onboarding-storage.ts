import { z } from "zod";

const STORAGE_KEY = "arko-onboarding:v1";

const recordSchema = z.object({
    projectId: z.string(),
    pending: z
        .object({ diagramId: z.string(), view: z.enum(["welcome", "tour"]) })
        .nullable()
        .catch(null),
});

export type OnboardingRecord = z.infer<typeof recordSchema>;

// A browser can refuse storage and then the choice lasts until the page closes
let fallback: OnboardingRecord | null = null;

export function readOnboarding(): OnboardingRecord | null {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (!stored) return fallback;
        const parsed = recordSchema.safeParse(JSON.parse(stored));
        return parsed.success ? parsed.data : fallback;
    } catch {
        return fallback;
    }
}

export function writeOnboarding(record: OnboardingRecord) {
    fallback = record;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch {
        return;
    }
}

export function clearPendingOnboarding() {
    const record = readOnboarding();
    if (record?.pending) writeOnboarding({ ...record, pending: null });
}
