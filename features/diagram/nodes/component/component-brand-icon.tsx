"use client";

import type { ComponentType } from "react";
import type { BrandIconName } from "./component-icon-names";
import { LogoSvg, type ComponentIconProps } from "./component-icon-renderer";
import { useLogoArtwork } from "./component-logo-store";

// A logo that downloads its family the first time it shows
// It keeps its size while the artwork is on its way so nothing jumps
export function createBrandIcon(name: BrandIconName): ComponentType<ComponentIconProps> {
    const scope = name.replace(":", "-");

    function BrandIcon(props: ComponentIconProps) {
        const artwork = useLogoArtwork(name);
        if (!artwork?.dark) {
            return <LogoSvg {...props} svg={artwork?.svg} scope={scope} invert={artwork?.invert} />;
        }
        return (
            <>
                <LogoSvg
                    {...props}
                    svg={artwork.svg}
                    scope={`${scope}-light`}
                    displayClassName="inline-flex dark:hidden"
                />
                <LogoSvg
                    {...props}
                    svg={artwork.dark}
                    scope={`${scope}-dark`}
                    displayClassName="hidden dark:inline-flex"
                />
            </>
        );
    }

    BrandIcon.displayName = `CloudIcon(${scope})`;
    return BrandIcon;
}
