import { describe, expect, it } from "vitest";
import { handleBody } from "./server";
import { buildOpenLink, readOpenLink } from "./link";

type Loose = ReturnType<typeof JSON.parse>;
const context = { origin: "https://arko.test" };
const call = async (method: string, params?: unknown, id: number | undefined = 1) => {
    const { body } = await handleBody(
        JSON.stringify({ jsonrpc: "2.0", id, method, params }),
        context,
    );
    return body as { result?: Loose; error?: { code: number } } | null;
};
const tool = async (name: string, args: unknown) => {
    const reply = await call("tools/call", { name, arguments: args });
    const result = reply!.result as { isError: boolean; structuredContent: Loose };
    return { isError: result.isError, data: result.structuredContent };
};

const spec = {
    format: "arko-spec",
    version: 1,
    title: "Shop",
    nodes: [
        { id: "web", label: "Web", icon: "globe" },
        { id: "api", label: "API" },
        { id: "db", label: "DB", icon: "database" },
    ],
    edges: [
        { from: "web", to: "api", label: "https" },
        { from: "api", to: "db" },
    ],
};

describe("mcp server", () => {
    it("starts and lists the tools", async () => {
        const start = await call("initialize", { protocolVersion: "2025-06-18" });
        expect(start?.result?.protocolVersion).toBe("2025-06-18");
        expect(start?.result?.serverInfo.name).toBe("arko");
        const list = await call("tools/list");
        expect(list?.result?.tools.map((t: { name: string }) => t.name)).toEqual([
            "arko_guide",
            "arko_catalog",
            "arko_icons",
            "arko_check",
            "arko_create",
            "arko_read",
            "arko_trace",
        ]);
    });
    it("stays silent on notifications and rejects unknown methods", async () => {
        const quiet = await handleBody(
            JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
            context,
        );
        expect(quiet.status).toBe(202);
        expect((await call("nope"))?.error?.code).toBe(-32601);
        expect((await handleBody("{", context)).status).toBe(400);
    });
    it("creates a diagram, links to it and reads it back", async () => {
        const made = await tool("arko_create", { spec });
        expect(made.isError).toBe(false);
        expect(made.data.nodes).toBe(3);
        expect(made.data.link).toMatch(/^https:\/\/arko\.test\/import#d=/);
        expect(JSON.parse(readOpenLink(made.data.link)!)).toEqual(spec);
        const read = await tool("arko_read", { link: made.data.link });
        expect(read.data.spec.nodes).toHaveLength(3);
        const again = await tool("arko_create", { spec: read.data.spec, includeFile: true });
        expect(again.isError).toBe(false);
        expect(JSON.parse(again.data.file).format).toBe("arko-diagram");
    });
    it("reports every problem of a bad spec", async () => {
        const bad = await tool("arko_check", {
            spec: { ...spec, nodes: [{ id: "a", label: "A", icon: "postgress" }, { id: "a" }] },
        });
        expect(bad.isError).toBe(true);
        expect(bad.data.problems.length).toBeGreaterThan(1);
    });
    it("traces what a node reaches", async () => {
        const traced = await tool("arko_trace", { spec, node: "api" });
        expect(traced.data.upstream.map((n: { id: string }) => n.id)).toEqual(["web"]);
        expect(traced.data.downstream.map((n: { id: string }) => n.id)).toEqual(["db"]);
        const missing = await tool("arko_trace", { spec, node: "zzz" });
        expect(missing.isError).toBe(true);
    });
    it("searches icons and describes the catalog", async () => {
        const found = await tool("arko_icons", { query: "postgres" });
        expect(found.data.icons.length).toBeGreaterThan(0);
        const catalog = await tool("arko_catalog", {});
        expect(catalog.data.nodes.kinds).toContain("table");
        expect(catalog.data.edges.animation.modes).toContain("dash");
        const guide = await call("resources/read", { uri: "arko://guide" });
        expect(guide?.result?.contents[0].text).toContain("Advanced features");
    });
    it("round trips a link", () => {
        const link = buildOpenLink("https://x.test/", "héllo".repeat(10));
        expect(readOpenLink(link!)).toBe("héllo".repeat(10));
    });
});

describe("mcp sequence", () => {
    const flow = {
        format: "arko-spec",
        version: 1,
        title: "Flow",
        nodes: [
            {
                id: "s",
                label: "Login",
                sequence: {
                    participants: ["app", "api"],
                    messages: [{ from: "app", to: "api", label: "POST /login" }],
                },
            },
        ],
    };

    it("checks, creates, reads back and describes a sequence", async () => {
        const check = await tool("arko_check", { spec: flow });
        expect(check.data.valid).toBe(true);
        const made = await tool("arko_create", { spec: flow });
        expect(made.isError).toBe(false);
        const read = await tool("arko_read", { link: made.data.link });
        expect(read.data.spec.nodes[0].sequence.messages[0].label).toBe("POST /login");
        expect((await tool("arko_trace", { spec: flow, node: "s" })).isError).toBe(false);
        const catalog = await tool("arko_catalog", {});
        expect(catalog.data.sequence.fragments).toContain("alt");
    });
});
