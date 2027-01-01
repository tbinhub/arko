export type OnboardingStepId = "add" | "connect" | "customize";

export type OnboardingStep = {
    id: OnboardingStepId;
    label: string;
    title: string;
    description: string;
    task: string;
    // The length of the clip for browsers that do not report it
    seconds: number;
};

export const onboardingSteps: readonly OnboardingStep[] = [
    {
        id: "add",
        label: "Add",
        title: "Add a node",
        description: "Click anything in the library and it lands on the canvas.",
        task: "Click MySQL in the library to put it on the canvas.",
        seconds: 4,
    },
    {
        id: "connect",
        label: "Connect",
        title: "Connect two nodes",
        description: "Connect one node to another by dragging from its edge.",
        task: "Move your cursor over repository, then drag from its right edge to the new node.",
        seconds: 4.8,
    },
    {
        id: "customize",
        label: "Customize",
        title: "Make it yours",
        description: "Customize a node’s name and color, or select an arrow to set it in motion.",
        task: "Choose a color preset, or enter a new name and press enter.",
        seconds: 11.7,
    },
];

export type OnboardingTheme = "light" | "dark";

export const ONBOARDING_VIDEO_WIDTH = 1280;
export const ONBOARDING_VIDEO_HEIGHT = 720;

export function onboardingVideo(step: OnboardingStepId, theme: OnboardingTheme) {
    return {
        src: `/onboarding/${step}-${theme}.webm`,
        poster: `/onboarding/${step}-${theme}.jpg`,
    };
}
