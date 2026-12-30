import * as tabler from "@tabler/icons-react";
import { icons as lucide } from "lucide-react";
import type { ComponentIcon } from "./component-icon-renderer";

// Whole icon packs for the picker
// Each name starts with its pack so it never competes with a system or cloud icon
function collect<Prefix extends string>(
    prefix: Prefix,
    entries: [string, unknown][],
    taken: Set<unknown>,
) {
    const icons: Record<string, ComponentIcon> = {};
    for (const [key, icon] of entries) {
        // Packs export the same drawing under older names too
        if (taken.has(icon)) continue;
        taken.add(icon);
        const name = key
            .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
            .replace(/([A-Z])([A-Z])/g, "$1-$2")
            .replace(/([a-z])([0-9])/g, "$1-$2")
            .toLowerCase();
        icons[`${prefix}:${name}`] ??= icon as ComponentIcon;
    }
    return icons as Record<`${Prefix}:${string}`, ComponentIcon>;
}

// Icons the library already offers are left out so none shows twice
export function createExtraIconRegistries(listed: readonly ComponentIcon[]) {
    const taken = new Set<unknown>(listed);
    const tablerIcons = Object.entries(tabler)
        // Brand logos only come from the library so both sides offer the same ones
        .filter(([key]) => /^Icon(?!Brand)[A-Z0-9]/.test(key))
        .map(([key, icon]): [string, unknown] => [key.slice(4), icon]);

    return {
        lucide: collect("lc", Object.entries(lucide), taken),
        tabler: collect("tb", tablerIcons, taken),
    };
}
