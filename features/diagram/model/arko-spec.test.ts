import { describe, expect, it } from "vitest";
import { componentIconNames } from "@/features/diagram/nodes/component/component-node-icons";
import { getAbsolutePosition } from "@/features/diagram/nodes/group/group-selection";
import { countEdgeCrossings } from "./auto-layout";
import { parseArkoFile, serializeArkoFile } from "./arko-file";
import { ArkoSpecError, buildDiagramFromSpec } from "./arko-spec";
import { createDiagramDocument } from "./templates";
import type { DiagramNode } from "./types";

type Rect = { id: string; left: number; top: number; right: number; bottom: number };

function sizeOf(node: DiagramNode) {
    return { width: node.width ?? 0, height: node.height ?? 0 };
}

function rectsOf(nodes: DiagramNode[]) {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    return new Map(
        nodes.map((node) => {
            const { x, y } = getAbsolutePosition(node, byId);
            const { width, height } = sizeOf(node);
            return [
                node.id,
                { id: node.id, left: x, top: y, right: x + width, bottom: y + height } as Rect,
            ];
        }),
    );
}

function overlaps(a: Rect, b: Rect) {
    return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function ancestorsOf(node: DiagramNode, byId: Map<string, DiagramNode>) {
    const result = new Set<string>();
    for (let id = node.parentId; id; id = byId.get(id)?.parentId) result.add(id);
    return result;
}

// Returns every geometry problem found in a laid out diagram
function layoutProblems(nodes: DiagramNode[]) {
    const problems: string[] = [];
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const rects = rectsOf(nodes);
    for (const node of nodes) {
        const rect = rects.get(node.id)!;
        if (![rect.left, rect.top, rect.right, rect.bottom].every(Number.isFinite)) {
            problems.push(`${node.id} has a bad position`);
        }
        if (node.parentId) {
            const parent = rects.get(node.parentId)!;
            if (
                rect.left < parent.left ||
                rect.top < parent.top ||
                rect.right > parent.right ||
                rect.bottom > parent.bottom
            ) {
                problems.push(`${node.id} sticks out of ${node.parentId}`);
            }
        }
    }
    for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
            const a = nodes[i];
            const b = nodes[j];
            // A group may overlap its own ancestors and descendants because it wraps them
            if (ancestorsOf(a, byId).has(b.id) || ancestorsOf(b, byId).has(a.id)) continue;
            if (overlaps(rects.get(a.id)!, rects.get(b.id)!)) {
                problems.push(`${a.id} overlaps ${b.id}`);
            }
        }
    }
    return problems;
}

function spec(body: Record<string, unknown>) {
    return { format: "arko-spec", version: 1, ...body };
}

function node(id: string, icon = "box", group?: string, label = id) {
    return { id, label, icon, ...(group ? { group } : {}) };
}

function chain(ids: string[]) {
    return ids.slice(1).map((to, index) => ({ from: ids[index], to }));
}

const threeTier = spec({
    title: "Three tier web app",
    groups: [
        { id: "vpc", label: "VPC", color: "blue" },
        { id: "public", label: "Public subnet", group: "vpc", color: "green" },
        { id: "private", label: "Private subnet", group: "vpc", color: "orange" },
        { id: "data", label: "Data layer", group: "private", color: "violet" },
    ],
    nodes: [
        node("users", "users"),
        node("cdn", "aws:cloudfront"),
        node("alb", "aws:elastic-load-balancing", "public"),
        node("api", "aws:ecs", "private"),
        node("worker", "aws:fargate", "private"),
        node("db", "aws:aurora", "data"),
        node("cache", "aws:elasticache", "data"),
        node("queue", "aws:sqs", "private"),
        node("logs", "aws:cloudwatch"),
    ],
    edges: [
        { from: "users", to: "cdn", label: "https" },
        { from: "cdn", to: "alb" },
        { from: "alb", to: "api", label: "http" },
        { from: "api", to: "db", label: "sql" },
        { from: "api", to: "cache", label: "redis" },
        { from: "api", to: "queue", label: "jobs" },
        { from: "queue", to: "worker" },
        { from: "worker", to: "db" },
        { from: "api", to: "logs", line: "dashed" },
        { from: "worker", to: "logs", line: "dashed" },
    ],
});

describe("arko spec building", () => {
    it("builds a complete diagram with groups from the short format", () => {
        const content = buildDiagramFromSpec(threeTier);

        expect(content.title).toBe("Three tier web app");
        expect(content.nodes.filter((n) => n.type === "group")).toHaveLength(4);
        expect(content.nodes.filter((n) => n.type === "component")).toHaveLength(9);
        expect(content.edges).toHaveLength(10);
        const api = content.nodes.find((n) => n.id === "api");
        expect(api).toMatchObject({ parentId: "private", data: { icon: "aws:ecs" } });
        expect(content.nodes.find((n) => n.id === "data")).toMatchObject({ parentId: "private" });
    });

    it("keeps parents before their children", () => {
        const content = buildDiagramFromSpec(threeTier);
        const seen = new Set<string>();
        for (const item of content.nodes) {
            if (item.parentId) expect(seen.has(item.parentId)).toBe(true);
            seen.add(item.id);
        }
    });

    it("lays out nested groups without overlaps and with every child inside", () => {
        const content = buildDiagramFromSpec(threeTier);

        expect(layoutProblems(content.nodes)).toEqual([]);
        expect(countEdgeCrossings(content.nodes, content.edges)).toBeLessThanOrEqual(1);
    });

    it("lays out the same spec the same way every time", () => {
        const first = buildDiagramFromSpec(threeTier);
        const second = buildDiagramFromSpec(threeTier);

        expect(second.nodes.map((n) => [n.id, n.position])).toEqual(
            first.nodes.map((n) => [n.id, n.position]),
        );
    });

    it("keeps a spread out fan lined up without overlaps", () => {
        const ids = ["a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8"];
        const content = buildDiagramFromSpec(
            spec({
                nodes: [
                    node("gateway", "aws:api-gateway"),
                    ...ids.map((id) => node(id, "aws:lambda")),
                ],
                edges: ids.map((to) => ({ from: "gateway", to, label: "route" })),
            }),
        );

        expect(layoutProblems(content.nodes)).toEqual([]);
        expect(countEdgeCrossings(content.nodes, content.edges)).toBe(0);
    });

    it("handles cycles and lines that skip ahead", () => {
        const content = buildDiagramFromSpec(
            spec({
                nodes: ["a", "b", "c", "d"].map((id) => node(id)),
                edges: [
                    ...chain(["a", "b", "c", "d"]),
                    { from: "d", to: "a", label: "retry" },
                    { from: "a", to: "d" },
                    { from: "b", to: "b" },
                ],
            }),
        );

        expect(layoutProblems(content.nodes)).toEqual([]);
        expect(content.edges).toHaveLength(6);
    });

    it("places unconnected nodes and separate clusters apart", () => {
        const content = buildDiagramFromSpec(
            spec({
                nodes: ["a", "b", "c", "d", "e", "f"].map((id) => node(id)),
                edges: [
                    { from: "a", to: "b" },
                    { from: "c", to: "d" },
                ],
            }),
        );

        expect(layoutProblems(content.nodes)).toEqual([]);
    });

    it("lays out lines that cross from one group into another", () => {
        const content = buildDiagramFromSpec(
            spec({
                groups: [
                    { id: "frontend", label: "Frontend", color: "blue" },
                    { id: "backend", label: "Backend", color: "green" },
                    { id: "storage", label: "Storage", color: "amber" },
                ],
                nodes: [
                    node("web", "dev:react", "frontend"),
                    node("mobile", "dev:swift", "frontend"),
                    node("auth", "dev:go", "backend"),
                    node("orders", "dev:java", "backend"),
                    node("search", "dev:python", "backend"),
                    node("pg", "data:postgresql", "storage"),
                    node("redis", "data:redis", "storage"),
                    node("es", "data:elasticsearch", "storage"),
                ],
                edges: [
                    { from: "web", to: "auth" },
                    { from: "web", to: "orders" },
                    { from: "mobile", to: "orders" },
                    { from: "mobile", to: "search" },
                    { from: "auth", to: "redis" },
                    { from: "orders", to: "pg" },
                    { from: "search", to: "es" },
                    { from: "auth", to: "pg" },
                ],
            }),
        );

        expect(layoutProblems(content.nodes)).toEqual([]);
        expect(countEdgeCrossings(content.nodes, content.edges)).toBeLessThanOrEqual(2);
    });

    it("lays out a large grouped diagram quickly and cleanly", () => {
        const groups = Array.from({ length: 6 }, (_, g) => ({ id: `g${g}`, label: `Zone ${g}` }));
        const nodes = Array.from({ length: 150 }, (_, i) =>
            node(`n${i}`, "aws:lambda", `g${i % 6}`),
        );
        const edges = Array.from({ length: 149 }, (_, i) => ({ from: `n${i}`, to: `n${i + 1}` }));
        const started = Date.now();

        const content = buildDiagramFromSpec(spec({ groups, nodes, edges }));

        expect(Date.now() - started).toBeLessThan(15000);
        expect(layoutProblems(content.nodes)).toEqual([]);
    });

    it("honours the requested direction", () => {
        const make = (direction: string) =>
            buildDiagramFromSpec(
                spec({
                    direction,
                    nodes: [node("a"), node("b"), node("c")],
                    edges: chain(["a", "b", "c"]),
                }),
            );
        const horizontal = make("horizontal");
        const vertical = make("vertical");

        const x = (content: ReturnType<typeof make>, id: string) =>
            content.nodes.find((n) => n.id === id)!.position;
        expect(x(horizontal, "c").x).toBeGreaterThan(x(horizontal, "a").x);
        expect(x(horizontal, "c").y).toBe(x(horizontal, "a").y);
        expect(x(vertical, "c").y).toBeGreaterThan(x(vertical, "a").y);
        expect(x(vertical, "c").x).toBe(x(vertical, "a").x);
    });

    it("maps line options to the diagram line settings", () => {
        const content = buildDiagramFromSpec(
            spec({
                nodes: [node("a"), node("b")],
                edges: [
                    {
                        from: "a",
                        to: "b",
                        label: "events",
                        color: "red",
                        line: "dashed",
                        shape: "step",
                        arrow: "both",
                        animated: true,
                    },
                ],
            }),
        );

        expect(content.edges[0].data).toMatchObject({
            label: "events",
            preset: "red",
            line: {
                style: "dashed",
                shape: "smooth-step",
                startMarker: "arrow-closed",
                endMarker: "arrow-closed",
            },
            animation: { enabled: true },
        });
    });

    it("accepts source and target in place of from and to", () => {
        const content = buildDiagramFromSpec(
            spec({ nodes: [node("a"), node("b")], edges: [{ source: "a", target: "b" }] }),
        );

        expect(content.edges[0]).toMatchObject({ source: "a", target: "b" });
    });

    it("accepts colors from the other palette", () => {
        const content = buildDiagramFromSpec(
            spec({
                groups: [{ id: "g", label: "G", color: "slate" }],
                nodes: [{ ...node("a", "box", "g"), color: "gray" }],
            }),
        );

        expect(content.nodes.find((n) => n.id === "g")).toMatchObject({ data: { color: "gray" } });
        expect(content.nodes.find((n) => n.id === "a")).toMatchObject({
            data: { appearance: { preset: "slate" } },
        });
    });

    it("makes a file the editor can open again", () => {
        const content = buildDiagramFromSpec(threeTier);
        const document = createDiagramDocument("d1");
        document.nodes = content.nodes;
        document.edges = content.edges;

        const reopened = parseArkoFile(serializeArkoFile(document));

        expect(reopened.nodes).toHaveLength(content.nodes.length);
        expect(reopened.edges).toHaveLength(content.edges.length);
    });

    it("is accepted by the file import", () => {
        const content = parseArkoFile(JSON.stringify(threeTier));

        expect(content.title).toBe("Three tier web app");
        expect(content.nodes).toHaveLength(13);
    });
});

describe("every icon", () => {
    it("can be used by name in the short format", () => {
        const names = [...componentIconNames];
        for (let start = 0; start < names.length; start += 200) {
            const slice = names.slice(start, start + 200);
            const content = buildDiagramFromSpec(
                spec({ nodes: slice.map((icon, i) => node(`n${start + i}`, icon)) }),
            );
            expect(content.nodes.map((n) => (n.type === "component" ? n.data.icon : null))).toEqual(
                slice,
            );
            expect(layoutProblems(content.nodes)).toEqual([]);
        }
    });
});

function problemsOf(body: unknown) {
    try {
        buildDiagramFromSpec(body);
    } catch (error) {
        if (error instanceof ArkoSpecError) return error.problems;
        throw error;
    }
    return [];
}

describe("arko spec problems", () => {
    it("names the closest icons for a wrong icon name", () => {
        const problems = problemsOf(spec({ nodes: [node("db", "postgress")] }));

        expect(problems).toHaveLength(1);
        expect(problems[0]).toContain('nodes[0] ("db")');
        expect(problems[0]).toContain('"data:postgresql"');
    });

    it("asks for the provider when a cloud icon name is not exact", () => {
        const problems = problemsOf(spec({ nodes: [node("fn", "lambda")] }));

        expect(problems[0]).toContain('"aws:lambda"');
    });

    it("finds the right icon for a short or wrong name", () => {
        expect(problemsOf(spec({ nodes: [node("lb", "aws:alb")] }))[0]).toContain(
            "aws:elastic-load-balancing",
        );
        expect(problemsOf(spec({ nodes: [node("db", "mongo-db")] }))[0]).toContain("data:mongodb");
        const content = buildDiagramFromSpec(
            spec({ nodes: [node("a", "postgres"), node("b", "k8s"), node("c", "golang")] }),
        );
        expect(content.nodes.map((n) => (n.type === "component" ? n.data.icon : ""))).toEqual([
            "data:postgresql",
            "ops:kubernetes",
            "dev:go",
        ]);
    });

    it("accepts the library spelling and the label of an icon", () => {
        const content = buildDiagramFromSpec(
            spec({ nodes: [node("a", "aws-ecs"), node("b", "PostgreSQL"), node("c", "Redis")] }),
        );

        expect(content.nodes.map((n) => (n.type === "component" ? n.data.icon : ""))).toEqual([
            "aws:ecs",
            "data:postgresql",
            "data:redis",
        ]);
    });

    it("reports every problem at once", () => {
        const problems = problemsOf(
            spec({
                groups: [{ id: "empty", label: "Empty" }],
                nodes: [node("a", "nope-icon"), node("a"), { id: "b" }],
                edges: [
                    { from: "a", to: "missing" },
                    { from: "a", to: "empty" },
                ],
            }),
        );

        expect(problems.length).toBeGreaterThanOrEqual(6);
        expect(problems.join("\n")).toContain("reuses the id");
        expect(problems.join("\n")).toContain('needs a "label"');
        expect(problems.join("\n")).toContain("that does not exist");
        expect(problems.join("\n")).toContain("Lines connect nodes and not groups");
        expect(problems.join("\n")).toContain("is empty");
    });

    it("points at a misspelled field and a misspelled node id", () => {
        const problems = problemsOf(
            spec({
                nodes: [{ id: "service", label: "Service", colour: "red" }, node("db")],
                edges: [{ from: "servce", to: "db" }],
            }),
        );

        expect(problems.join("\n")).toContain('Did you mean "color"?');
        expect(problems.join("\n")).toContain('Did you mean "service"?');
    });

    it("rejects groups that contain each other and unknown groups", () => {
        const problems = problemsOf(
            spec({
                groups: [
                    { id: "a", label: "A", group: "b" },
                    { id: "b", label: "B", group: "a" },
                ],
                nodes: [node("n", "box", "nowhere")],
            }),
        );

        expect(problems.join("\n")).toContain("contain each other");
        expect(problems.join("\n")).toContain('"nowhere"');
    });

    it("rejects text that is too long and a bad color", () => {
        const problems = problemsOf(
            spec({
                nodes: [{ id: "a", label: "x".repeat(200), color: "plaid" }],
            }),
        );

        expect(problems.join("\n")).toContain("the limit is 80");
        expect(problems.join("\n")).toContain('field "color" must be one of');
    });

    it("rejects an empty spec and one from a newer version", () => {
        expect(problemsOf(spec({ nodes: [] }))[0]).toContain("at least one node");
        expect(() => buildDiagramFromSpec(spec({ version: 99, nodes: [node("a")] }))).toThrow(
            "newer version",
        );
    });

    it("gives the import a readable message", () => {
        expect(() => parseArkoFile(JSON.stringify(spec({ nodes: [node("a", "nope")] })))).toThrow(
            /1 problem to fix[\s\S]*does not exist/,
        );
    });
});
