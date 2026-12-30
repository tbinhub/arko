import type { ComponentType, ForwardRefExoticComponent, RefAttributes, SVGProps } from "react";
import { cn } from "cn";

export type ComponentIconProps = SVGProps<SVGSVGElement>;

export type ComponentIcon =
    | ComponentType<ComponentIconProps>
    | ForwardRefExoticComponent<ComponentIconProps & RefAttributes<SVGSVGElement>>;

// Ids inside a drawing get a prefix so two logos on one page never mix
export function scopeSvgIdentifiers(svg: string, scope: string) {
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

type LogoSvgProps = ComponentIconProps & {
    svg: string | undefined;
    scope: string;
    // Tailwind display classes so a themed logo shows one drawing per theme
    displayClassName?: string;
    invert?: "light" | "dark";
};

const invertClassNames = {
    dark: "dark:invert",
    light: "invert dark:invert-0",
};

export function LogoSvg({
    svg,
    scope,
    displayClassName = "inline-flex",
    invert,
    className,
    "aria-label": ariaLabel,
    role,
}: LogoSvgProps) {
    return (
        <span
            aria-hidden={ariaLabel ? undefined : true}
            aria-label={ariaLabel}
            data-cloud-icon={scope}
            role={role}
            className={cn(
                displayClassName,
                "shrink-0 [&>svg]:size-full",
                invert && invertClassNames[invert],
                className,
            )}
            dangerouslySetInnerHTML={{ __html: svg ?? "" }}
        />
    );
}

// A logo from artwork that is already in the bundle
export function createRawSvgIcon(svg: string, scope: string): ComponentType<ComponentIconProps> {
    const scopedSvg = scopeSvgIdentifiers(svg, scope);

    function RawSvgIcon(props: ComponentIconProps) {
        return <LogoSvg {...props} svg={scopedSvg} scope={scope} />;
    }

    RawSvgIcon.displayName = `CloudIcon(${scope})`;
    return RawSvgIcon;
}
