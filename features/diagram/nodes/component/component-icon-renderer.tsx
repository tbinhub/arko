import {
    createElement,
    Fragment,
    type ComponentType,
    type ForwardRefExoticComponent,
    type RefAttributes,
    type SVGProps,
} from "react";

type ComponentIconProps = SVGProps<SVGSVGElement>;

export type ComponentIcon =
    | ComponentType<ComponentIconProps>
    | ForwardRefExoticComponent<ComponentIconProps & RefAttributes<SVGSVGElement>>;

function scopeSvgIdentifiers(svg: string, scope: string) {
    const normalizedSvg = svg.replace(/<\?xml[\s\S]*?\?>/g, "").trim();
    const scopedClasses = normalizedSvg.replace(/class="([^"]+)"/g, (_, classNames: string) => {
        const value = classNames
            .split(/\s+/)
            .map((className) => `${scope}-${className}`)
            .join(" ");
        return `class="${value}"`;
    });

    return scopedClasses
        .replace(/<style>([\s\S]*?)<\/style>/g, (_, css: string) => {
            const scopedCss = css.replace(/\.([a-zA-Z_][\w-]*)/g, `.${scope}-$1`);
            return `<style>${scopedCss}</style>`;
        })
        .replace(/id="([^"]+)"/g, `id="${scope}-$1"`)
        .replace(/url\(#([^)]+)\)/g, `url(#${scope}-$1)`)
        .replace(/(href|xlink:href)="#([^"]+)"/g, `$1="#${scope}-$2"`);
}

type RawSvgIconOptions = {
    /** Black-only logos disappear on a dark canvas, so flip them to white there. */
    invertOnDark?: boolean;
    /** White-only logos disappear on a light canvas, so flip them to black there. */
    invertOnLight?: boolean;
    /** Tailwind display classes; themed icons use them to show only one variant per theme. */
    displayClassName?: string;
};

export function createRawSvgIcon(
    svg: string,
    scope: string,
    {
        invertOnDark = false,
        invertOnLight = false,
        displayClassName = "inline-flex",
    }: RawSvgIconOptions = {},
): ComponentType<ComponentIconProps> {
    const scopedSvg = scopeSvgIdentifiers(svg, scope);
    const baseClassName = `${displayClassName} shrink-0 [&>svg]:size-full ${invertOnDark ? "dark:invert" : ""} ${invertOnLight ? "invert dark:invert-0" : ""}`;

    function RawSvgIcon({ className, "aria-label": ariaLabel, role }: ComponentIconProps) {
        return createElement("span", {
            "aria-hidden": ariaLabel ? undefined : true,
            "aria-label": ariaLabel,
            "data-cloud-icon": scope,
            role,
            className: `${baseClassName} ${className ?? ""}`,
            dangerouslySetInnerHTML: { __html: scopedSvg },
        });
    }

    RawSvgIcon.displayName = `CloudIcon(${scope})`;
    return RawSvgIcon;
}

/** A logo that ships separate artwork for light and dark themes; only the matching one shows. */
export function createThemedSvgIcon(
    lightSvg: string,
    darkSvg: string,
    scope: string,
): ComponentType<ComponentIconProps> {
    const LightIcon = createRawSvgIcon(lightSvg, `${scope}-light`, {
        displayClassName: "inline-flex dark:hidden",
    });
    const DarkIcon = createRawSvgIcon(darkSvg, `${scope}-dark`, {
        displayClassName: "hidden dark:inline-flex",
    });

    function ThemedSvgIcon(props: ComponentIconProps) {
        return createElement(
            Fragment,
            null,
            createElement(LightIcon, props),
            createElement(DarkIcon, props),
        );
    }

    ThemedSvgIcon.displayName = `CloudIcon(${scope})`;
    return ThemedSvgIcon;
}
