"use client";

import {
    isBrandedComponentIconName,
    isComponentIconName,
    type BrandIconName,
} from "./component-icon-names";
import { createBrandIcon } from "./component-brand-icon";
import type { ComponentIcon } from "./component-icon-renderer";
import { systemIconRegistry } from "./component-system-icons";

export type { ComponentIcon } from "./component-icon-renderer";

// Each logo keeps one component for good so React never mounts it again
const brandIcons = new Map<BrandIconName, ComponentIcon>();

export function getComponentIcon(name: string): ComponentIcon {
    if (!isComponentIconName(name)) return systemIconRegistry.box;
    if (!isBrandedComponentIconName(name)) return systemIconRegistry[name];

    let icon = brandIcons.get(name);
    if (!icon) {
        icon = createBrandIcon(name);
        brandIcons.set(name, icon);
    }
    return icon;
}
