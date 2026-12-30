import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { buildLogoArtwork } from "./build-logo-artwork";

const folder = join(process.cwd(), "features/diagram/nodes/component/artwork");

it("keeps the logo artwork in sync with the logo package", async () => {
    const families = await buildLogoArtwork();

    for (const [family, logos] of Object.entries(families)) {
        const target = join(folder, `${family}.json`);
        const expected = `${JSON.stringify(logos)}\n`;
        if (process.env.UPDATE_LOGO_ARTWORK === "1") writeFileSync(target, expected);
        const inSync = readFileSync(target, "utf8") === expected;
        expect(inSync, `run UPDATE_LOGO_ARTWORK=1 npm test to regenerate ${family}.json`).toBe(
            true,
        );
    }
}, 30_000);
