import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import {
    agentGuideExample,
    buildAgentGuideFile,
    buildIconReferenceFile,
    buildMoreIconsFile,
    buildSkillFile,
    roleIcons,
} from "./agent-docs";
import { buildDiagramFromSpec } from "./arko-spec";
import { countEdgeNodeHits } from "./auto-layout";
import { getIconCatalog } from "./icon-catalog";

const root = process.cwd();
const checker = join(root, "skills/arko/scripts/check.mjs");

const files = [
    ["skills/arko/SKILL.md", buildSkillFile],
    ["skills/arko/references/icons.md", buildIconReferenceFile],
    ["skills/arko/references/more-icons.md", buildMoreIconsFile],
    ["public/agent.md", buildAgentGuideFile],
] as const;

describe("agent docs", () => {
    for (const [path, build] of files) {
        it(`keeps ${path} in sync`, () => {
            const expected = build();
            const target = join(root, path);

            if (process.env.UPDATE_AGENT_DOCS === "1") {
                mkdirSync(dirname(target), { recursive: true });
                writeFileSync(target, expected);
            }

            const actual = readFileSync(target, "utf8");
            expect(actual, "run UPDATE_AGENT_DOCS=1 npm test to regenerate").toBe(expected);
        });
    }

    it("builds the example in the guide", () => {
        const diagram = buildDiagramFromSpec(agentGuideExample);
        expect(diagram.nodes.length).toBe(11);
        expect(diagram.edges.length).toBe(10);
        expect(countEdgeNodeHits(diagram.nodes, diagram.edges)).toBe(0);
    });

    it("builds every example of the skill cleanly", () => {
        const folder = join(root, "skills/arko/examples");
        const files = readdirSync(folder).filter((name) => name.endsWith(".arko"));
        expect(files.length).toBeGreaterThan(0);
        for (const name of files) {
            const diagram = buildDiagramFromSpec(
                JSON.parse(readFileSync(join(folder, name), "utf8")),
            );
            expect(countEdgeNodeHits(diagram.nodes, diagram.edges), name).toBe(0);
        }
    });

    it("passes every example through the checker of the skill", () => {
        const folder = join(root, "skills/arko/examples");
        for (const name of readdirSync(folder).filter((item) => item.endsWith(".arko"))) {
            const output = execFileSync(process.execPath, [checker, join(folder, name)], {
                encoding: "utf8",
            });
            expect(output, name).toMatch(/^OK /m);
            expect(output, name).not.toMatch(/^(ERROR|WARN) /m);
        }
    });

    it("lets the checker of the skill catch what Arko rejects", () => {
        const folder = mkdtempSync(join(tmpdir(), "arko-check-"));
        const file = join(folder, "bad.arko");
        const spec = structuredClone(agentGuideExample) as {
            nodes: Record<string, unknown>[];
        };
        spec.nodes[0].group = "blue";
        spec.nodes[1].icon = "postgress";
        writeFileSync(file, JSON.stringify(spec));
        const run = spawnSync(process.execPath, [checker, file], { encoding: "utf8" });
        expect(run.status).toBe(1);
        expect(run.stdout).toContain(`"group": "blue" which is a color`);
        expect(run.stdout).toContain(`icon "postgress" is not in the icon list`);
        expect(() => buildDiagramFromSpec(spec)).toThrow();
    });

    it("only names icons that exist in the role table", () => {
        const names = new Set(
            getIconCatalog().flatMap((group) => group.icons.map((icon) => icon.name)),
        );
        for (const [role, icon] of roleIcons) expect(names.has(icon), role).toBe(true);
    });

    it("lists every icon", () => {
        const text = buildIconReferenceFile() + buildMoreIconsFile();
        for (const group of getIconCatalog()) {
            for (const icon of group.icons) {
                expect(text).toContain(`\`${icon.name}\``);
            }
        }
    });
});
