"use client";

import { useSyncExternalStore } from "react";
import type { BrandIconName } from "./component-icon-names";

export type LogoArtwork = {
    svg: string;
    // Separate drawing for the dark theme
    dark?: string;
    // Theme where a one color logo is flipped to stay visible
    invert?: "light" | "dark";
};

type LogoFile = Record<string, LogoArtwork>;

function asLogos(file: { default: object }) {
    return file.default as LogoFile;
}

// One file per family so a diagram only downloads the logos of the providers it uses
const loaders = {
    aws: () => import("./artwork/aws.json").then(asLogos),
    gcp: () => import("./artwork/gcp.json").then(asLogos),
    k8s: () => import("./artwork/k8s.json").then(asLogos),
    ai: () => import("./artwork/ai.json").then(asLogos),
    data: () => import("./artwork/data.json").then(asLogos),
    ops: () => import("./artwork/ops.json").then(asLogos),
    dev: () => import("./artwork/dev.json").then(asLogos),
} satisfies Record<string, () => Promise<LogoFile>>;

export type LogoFamily = keyof typeof loaders;

const loaded = new Map<LogoFamily, LogoFile>();
const pending = new Map<LogoFamily, Promise<void>>();
const listeners = new Set<() => void>();

function familyOf(name: BrandIconName) {
    return name.slice(0, name.indexOf(":")) as LogoFamily;
}

export function loadLogoFamily(family: LogoFamily) {
    let request = pending.get(family);
    if (!request) {
        request = loaders[family]().then(
            (file) => {
                loaded.set(family, file);
                listeners.forEach((listener) => listener());
            },
            () => {
                // A failed download is tried again the next time an icon asks for it
                pending.delete(family);
            },
        );
        pending.set(family, request);
    }
    return request;
}

// Waits for the logos that are still on their way so an image never misses one
export function logosReady() {
    return Promise.all(pending.values());
}

function subscribeTo(family: LogoFamily) {
    return (listener: () => void) => {
        listeners.add(listener);
        if (!loaded.has(family)) void loadLogoFamily(family);
        return () => {
            listeners.delete(listener);
        };
    };
}

// One stable subscribe function per family because React subscribes again when it changes
const subscribers = new Map<LogoFamily, ReturnType<typeof subscribeTo>>();

function subscriberFor(family: LogoFamily) {
    let subscribe = subscribers.get(family);
    if (!subscribe) {
        subscribe = subscribeTo(family);
        subscribers.set(family, subscribe);
    }
    return subscribe;
}

export function useLogoArtwork(name: BrandIconName): LogoArtwork | undefined {
    const family = familyOf(name);
    return useSyncExternalStore(
        subscriberFor(family),
        () => loaded.get(family)?.[name],
        () => undefined,
    );
}
