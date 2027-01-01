import { create } from "zustand";

type OnboardingState = {
    view: "welcome" | "tour" | null;
    show: (view: "welcome" | "tour" | null) => void;
};

export const useOnboardingStore = create<OnboardingState>()((set) => ({
    view: null,
    show: (view) => set({ view }),
}));
