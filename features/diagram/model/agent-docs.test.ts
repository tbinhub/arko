import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import {
    agentGuideExample,
    buildAgentGuideFile,
    buildIconReferenceFile,
    buildSkillFile,
} from "./agent-docs";
import { buildDiagramFromSpec } from "./arko-spec";
import { countEdgeNodeHits } from "./auto-layout";
import { getIconCatalog } from "./icon-catalog";

const root = process.cwd();

const files = [
    ["skills/arko/SKILL.md", buildSkillFile],
    ["skills/arko/references/icons.md", buildIconReferenceFile],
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
        expect(diagram.nodes.length).toBe(8);
        expect(diagram.edges.length).toBe(5);
        expect(countEdgeNodeHits(diagram.nodes, diagram.edges)).toBe(0);
    });

    it("lists every icon", () => {
        const text = buildIconReferenceFile();
        for (const group of getIconCatalog()) {
            for (const icon of group.icons) {
                expect(text).toContain(`\`${icon.name}\``);
            }
        }
    });
});
