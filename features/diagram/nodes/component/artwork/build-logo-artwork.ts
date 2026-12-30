import type { BrandIconName } from "../component-icon-names";
import type { LogoArtwork, LogoFamily } from "../component-logo-store";
import { scopeSvgIdentifiers } from "../component-icon-renderer";
import { logoSources, type LogoSource } from "./logo-sources";

type LogoModule = { svg: string; variants: Record<string, string> };

async function drawLogo(name: string, source: LogoSource): Promise<LogoArtwork> {
    const { svg, variants } = (await import(`@thesvg/icons/${source.logo}`)) as LogoModule;
    const scope = name.replace(":", "-");

    if (source.themed || source.recolor) {
        const { recolor } = source;
        const [light, dark] = source.themed
            ? source.themed.map((variant) => variants[variant])
            : (["light", "dark"] as const).map((theme) =>
                  recolor?.theme === theme ? svg.replaceAll(recolor.from, recolor.to) : svg,
              );
        return {
            svg: scopeSvgIdentifiers(light, `${scope}-light`),
            dark: scopeSvgIdentifiers(dark, `${scope}-dark`),
        };
    }

    const drawing = source.variant ? variants[source.variant] : svg;
    return {
        svg: scopeSvgIdentifiers(drawing, scope),
        ...(source.invert ? { invert: source.invert } : {}),
    };
}

// The logo package ships every size and wordmark of a logo in one module
// Only the drawings Arko shows are copied out and each family gets its own file
export async function buildLogoArtwork() {
    const families = {} as Record<LogoFamily, Record<string, LogoArtwork>>;
    for (const [name, source] of Object.entries(logoSources) as [BrandIconName, LogoSource][]) {
        const family = name.slice(0, name.indexOf(":")) as LogoFamily;
        families[family] ??= {};
        families[family][name] = await drawLogo(name, source);
    }
    return families;
}
