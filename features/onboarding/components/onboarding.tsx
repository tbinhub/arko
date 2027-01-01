"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import { useDiagramStoreApi } from "@/features/diagram/store/diagram-store-provider";
import {
    clearPendingOnboarding,
    readOnboarding,
} from "@/features/onboarding/lib/onboarding-storage";
import { useOnboardingStore } from "@/features/onboarding/lib/onboarding-store";
import { createStarter } from "@/features/onboarding/lib/open-starter";
import { isUntouchedStarter } from "@/features/onboarding/model/starter-diagram";
import { useIsDesktop } from "@/hooks/use-is-desktop";

const WelcomeDialog = dynamic(() => import("./welcome-dialog").then((m) => m.WelcomeDialog), {
    ssr: false,
});
const Tour = dynamic(() => import("./tour").then((m) => m.Tour), { ssr: false });

export function Onboarding({ diagramId }: { diagramId: string }) {
    const view = useOnboardingStore((state) => state.view);
    const show = useOnboardingStore((state) => state.show);
    const storeApi = useDiagramStoreApi();
    const isDesktop = useIsDesktop();
    const router = useRouter();

    useEffect(() => {
        const pending = readOnboarding()?.pending;
        if (pending?.diagramId === diagramId) show(pending.view);
        return () => show(null);
    }, [diagramId, show]);

    function close() {
        clearPendingOnboarding();
        show(null);
    }

    async function startTour() {
        if (isUntouchedStarter(storeApi.getState().document)) {
            clearPendingOnboarding();
            show("tour");
            return;
        }
        try {
            const route = await createStarter("tour");
            show(null);
            router.push(route);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "The tour could not start.");
        }
    }

    if (view === "welcome") {
        return (
            <WelcomeDialog
                canTour={isDesktop}
                onClose={close}
                onStartTour={() => void startTour()}
            />
        );
    }
    // The tour points at panels that a small screen does not have
    if (view === "tour" && isDesktop) return <Tour onClose={close} />;
    return null;
}
