import { describe, expect, it } from "vitest";
import { componentIconNames } from "@/features/diagram/nodes/component/component-node-icons";
import { getAbsolutePosition } from "@/features/diagram/nodes/group/group-selection";
import { countEdgeCrossings } from "./auto-layout";
import { parseArkoFile, serializeArkoFile } from "./arko-file";
import { ArkoSpecError, buildDiagramFromSpec } from "./arko-spec";
import { createDiagramDocument } from "./templates";
import type { ComponentNode } from "@/features/diagram/nodes/component/component-node.types";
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

// Checks the drawn routes of every line against every node that is not one of its ends
function countEdgeNodeHitsAlongRoutes(content: ReturnType<typeof buildDiagramFromSpec>) {
    const rects = rectsOf(content.nodes);
    const solid = content.nodes.filter((n) => n.type !== "group");
    let hits = 0;
    for (const edge of content.edges) {
        const from = rects.get(edge.source)!;
        const to = rects.get(edge.target)!;
        const anchor = (rect: typeof from, side: string | null | undefined) => {
            const x = Math.round((rect.left + rect.right) / 2);
            const y = Math.round((rect.top + rect.bottom) / 2);
            if (side === "left") return { x: rect.left, y };
            if (side === "right") return { x: rect.right, y };
            if (side === "top") return { x, y: rect.top };
            return { x, y: rect.bottom };
        };
        const points = [
            anchor(from, edge.sourceHandle),
            ...edge.data!.line.bendPoints,
            anchor(to, edge.targetHandle),
        ];
        for (const other of solid) {
            if (other.id === edge.source || other.id === edge.target) continue;
            const r = rects.get(other.id)!;
            const crosses = points.slice(1).some((b, i) => {
                const a = points[i];
                const left = Math.min(a.x, b.x);
                const right = Math.max(a.x, b.x);
                const top = Math.min(a.y, b.y);
                const bottom = Math.max(a.y, b.y);
                return left < r.right && right > r.left && top < r.bottom && bottom > r.top;
            });
            if (crosses) hits += 1;
        }
    }
    return hits;
}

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

    it("keeps the main flow on one straight line with side parts beside it", () => {
        const diagram = buildDiagramFromSpec({
            format: "arko-spec",
            version: 1,
            title: "Real time data pipeline",
            groups: [
                {
                    id: "docker",
                    label: "Docker",
                    color: "blue",
                },
            ],
            nodes: [
                {
                    id: "api",
                    label: "Random user api",
                    icon: "cloud-cog",
                },
                {
                    id: "airflow",
                    label: "Airflow",
                    icon: "data:airflow",
                    group: "docker",
                },
                {
                    id: "pg",
                    label: "PostgreSQL",
                    icon: "data:postgresql",
                    group: "docker",
                },
                {
                    id: "kafka",
                    label: "Kafka",
                    icon: "data:kafka",
                    group: "docker",
                },
                {
                    id: "zk",
                    label: "ZooKeeper",
                    icon: "data:zookeeper",
                    group: "docker",
                },
                {
                    id: "cc",
                    label: "Control Center",
                    icon: "monitor-cog",
                    group: "docker",
                },
                {
                    id: "sr",
                    label: "Schema Registry",
                    icon: "list-tree",
                    group: "docker",
                },
                {
                    id: "master",
                    label: "Spark master",
                    icon: "data:apache-spark",
                    group: "docker",
                },
                {
                    id: "workers",
                    label: "Spark workers",
                    icon: "data:apache-spark",
                    group: "docker",
                },
                {
                    id: "cass",
                    label: "Cassandra",
                    icon: "data:cassandra",
                },
            ],
            edges: [
                {
                    from: "api",
                    to: "airflow",
                    label: "extract",
                },
                {
                    from: "airflow",
                    to: "pg",
                    label: "metadata",
                },
                {
                    from: "airflow",
                    to: "kafka",
                    label: "streaming",
                },
                {
                    from: "kafka",
                    to: "zk",
                    label: "coordination",
                },
                {
                    from: "kafka",
                    to: "cc",
                },
                {
                    from: "kafka",
                    to: "sr",
                },
                {
                    from: "sr",
                    to: "cc",
                    label: "schema",
                },
                {
                    from: "kafka",
                    to: "master",
                    label: "readStream",
                },
                {
                    from: "master",
                    to: "workers",
                    label: "coordinate",
                },
                {
                    from: "workers",
                    to: "cass",
                    label: "writeStream",
                },
            ],
        });
        const nodes = new Map(diagram.nodes.map((n) => [n.id, n]));
        const middle = (id: string) => {
            const node = nodes.get(id)!;
            return getAbsolutePosition(node, nodes).y + (node.height ?? 0) / 2;
        };

        // the flow from the api to cassandra runs along one row
        for (const id of ["airflow", "kafka", "master", "workers", "cass"]) {
            expect(Math.abs(middle(id) - middle("api"))).toBeLessThanOrEqual(8);
        }
        // the parts that hang off the flow sit above their parent
        expect(middle("pg")).toBeLessThan(middle("airflow"));
        expect(middle("zk")).toBeLessThan(middle("kafka"));
        // lines default to straight or square bends and never to curves
        const shapes = new Set(diagram.edges.map((edge) => edge.data!.line.shape));
        expect(shapes.has("bezier")).toBe(false);
        expect(shapes.has("straight")).toBe(true);
    });

    describe("on a grid placed by the agent", () => {
        const placed = (id: string, row: number, col: number, group?: string) => ({
            ...node(id, "box", group),
            row,
            col,
        });
        const middleOf = (content: ReturnType<typeof buildDiagramFromSpec>) => {
            const nodes = new Map(content.nodes.map((n) => [n.id, n]));
            return (id: string) => {
                const at = nodes.get(id)!;
                const { x, y } = getAbsolutePosition(at, nodes);
                return { x: x + (at.width ?? 0) / 2, y: y + (at.height ?? 0) / 2 };
            };
        };

        it("lines up every row and column and draws neighbours with straight lines", () => {
            const content = buildDiagramFromSpec(
                spec({
                    groups: [{ id: "g", label: "Group" }],
                    nodes: [
                        placed("a", 1, 0),
                        placed("b", 1, 1, "g"),
                        placed("c", 1, 2, "g"),
                        placed("up", 0, 1, "g"),
                        placed("down", 2, 2, "g"),
                    ],
                    edges: [
                        ...chain(["a", "b", "c"]),
                        { from: "b", to: "up" },
                        { from: "c", to: "down" },
                    ],
                }),
            );
            const middle = middleOf(content);

            expect(middle("b").y).toBe(middle("a").y);
            expect(middle("c").y).toBe(middle("a").y);
            expect(middle("up").x).toBe(middle("b").x);
            expect(middle("down").x).toBe(middle("c").x);
            expect(middle("up").y).toBeLessThan(middle("b").y);
            expect(layoutProblems(content.nodes)).toEqual([]);
            for (const edge of content.edges) expect(edge.data!.line.shape).toBe("straight");
        });

        it("drops empty rows and columns", () => {
            const tight = buildDiagramFromSpec(
                spec({ nodes: [placed("a", 0, 0), placed("b", 0, 1)] }),
            );
            const loose = buildDiagramFromSpec(
                spec({ nodes: [placed("a", 0, 0), placed("b", 0, 7)] }),
            );

            expect(middleOf(loose)("b")).toEqual(middleOf(tight)("b"));
        });

        it("routes lines around nodes with square corners", () => {
            const content = buildDiagramFromSpec({
                format: "arko-spec",
                version: 1,
                title: "Ontology platform",
                groups: [
                    {
                        id: "sources",
                        label: "Sources",
                        color: "gray",
                    },
                    {
                        id: "lake",
                        label: "Lakehouse",
                        color: "amber",
                    },
                    {
                        id: "ontology",
                        label: "Ontology layer",
                        color: "violet",
                    },
                    {
                        id: "serving",
                        label: "Serving",
                        color: "cyan",
                    },
                    {
                        id: "governance",
                        label: "Governance",
                        color: "rose",
                    },
                    {
                        id: "platform",
                        label: "Platform",
                        color: "indigo",
                    },
                ],
                nodes: [
                    {
                        id: "erp",
                        label: "ERP database",
                        icon: "data:postgresql",
                        row: 0,
                        col: 0,
                        group: "sources",
                    },
                    {
                        id: "crm",
                        label: "CRM api",
                        icon: "braces",
                        row: 1,
                        col: 0,
                        group: "sources",
                    },
                    {
                        id: "iot",
                        label: "IoT devices",
                        icon: "cpu",
                        row: 2,
                        col: 0,
                        group: "sources",
                    },
                    {
                        id: "kafka",
                        label: "Event stream",
                        icon: "data:kafka",
                        row: 1,
                        col: 1,
                        color: "blue",
                    },
                    {
                        id: "airflow",
                        label: "Orchestrator",
                        icon: "data:airflow",
                        row: 0,
                        col: 3,
                        group: "lake",
                    },
                    {
                        id: "raw",
                        label: "Raw zone",
                        icon: "data:minio",
                        row: 1,
                        col: 2,
                        group: "lake",
                    },
                    {
                        id: "spark",
                        label: "Spark jobs",
                        icon: "data:apache-spark",
                        row: 1,
                        col: 3,
                        group: "lake",
                    },
                    {
                        id: "curated",
                        label: "Curated zone",
                        icon: "data:minio",
                        row: 1,
                        col: 4,
                        group: "lake",
                    },
                    {
                        id: "schema",
                        label: "Ontology schema",
                        icon: "layers",
                        row: 0,
                        col: 5,
                        group: "ontology",
                    },
                    {
                        id: "extract",
                        label: "Entity extraction",
                        icon: "ai:langchain",
                        row: 1,
                        col: 5,
                        group: "ontology",
                    },
                    {
                        id: "graph",
                        label: "Knowledge graph",
                        icon: "data:neo4j",
                        row: 1,
                        col: 6,
                        group: "ontology",
                    },
                    {
                        id: "reason",
                        label: "Rule reasoner",
                        icon: "brain-circuit",
                        row: 0,
                        col: 6,
                        group: "ontology",
                    },
                    {
                        id: "vectors",
                        label: "Vector index",
                        icon: "ai:qdrant",
                        row: 2,
                        col: 6,
                        group: "ontology",
                    },
                    {
                        id: "gql",
                        label: "Graph api",
                        icon: "dev:graphql",
                        row: 1,
                        col: 7,
                        group: "serving",
                    },
                    {
                        id: "agent",
                        label: "Llm agent",
                        icon: "ai:claude",
                        row: 2,
                        col: 7,
                        group: "serving",
                    },
                    {
                        id: "users",
                        label: "Analysts",
                        icon: "users",
                        row: 1,
                        col: 8,
                    },
                    {
                        id: "catalog",
                        label: "Data catalog",
                        icon: "package-open",
                        row: 4,
                        col: 2,
                        group: "governance",
                    },
                    {
                        id: "lineage",
                        label: "Lineage",
                        icon: "waypoints",
                        row: 4,
                        col: 3,
                        group: "governance",
                    },
                    {
                        id: "idp",
                        label: "Identity",
                        icon: "ops:keycloak",
                        row: 4,
                        col: 4,
                        group: "governance",
                    },
                    {
                        id: "k8s",
                        label: "Kubernetes",
                        icon: "ops:kubernetes",
                        row: 4,
                        col: 5,
                        group: "platform",
                    },
                    {
                        id: "argo",
                        label: "Argo cd",
                        icon: "ops:argocd",
                        row: 4,
                        col: 6,
                        group: "platform",
                    },
                    {
                        id: "grafana",
                        label: "Grafana",
                        icon: "ops:grafana",
                        row: 4,
                        col: 7,
                        group: "platform",
                    },
                ],
                edges: [
                    {
                        from: "erp",
                        to: "kafka",
                        label: "cdc",
                    },
                    {
                        from: "crm",
                        to: "kafka",
                    },
                    {
                        from: "iot",
                        to: "kafka",
                        label: "mqtt",
                    },
                    {
                        from: "kafka",
                        to: "raw",
                    },
                    {
                        from: "raw",
                        to: "spark",
                    },
                    {
                        from: "spark",
                        to: "curated",
                    },
                    {
                        from: "airflow",
                        to: "spark",
                        label: "schedule",
                        line: "dashed",
                    },
                    {
                        from: "curated",
                        to: "extract",
                    },
                    {
                        from: "schema",
                        to: "extract",
                        line: "dashed",
                    },
                    {
                        from: "extract",
                        to: "graph",
                        label: "triples",
                    },
                    {
                        from: "reason",
                        to: "graph",
                        label: "infer",
                        line: "dashed",
                    },
                    {
                        from: "extract",
                        to: "vectors",
                        label: "embed",
                    },
                    {
                        from: "graph",
                        to: "gql",
                    },
                    {
                        from: "vectors",
                        to: "agent",
                    },
                    {
                        from: "gql",
                        to: "agent",
                        label: "tools",
                    },
                    {
                        from: "gql",
                        to: "users",
                    },
                    {
                        from: "agent",
                        to: "users",
                    },
                    {
                        from: "curated",
                        to: "catalog",
                        label: "register",
                        line: "dashed",
                    },
                    {
                        from: "argo",
                        to: "k8s",
                        label: "deploy",
                    },
                    {
                        from: "k8s",
                        to: "grafana",
                        label: "metrics",
                        line: "dashed",
                    },
                ],
            });

            expect(layoutProblems(content.nodes)).toEqual([]);
            expect(countEdgeNodeHitsAlongRoutes(content)).toBe(0);
            const curved = content.edges.filter((edge) => edge.data!.line.shape === "bezier");
            expect(curved).toEqual([]);
        });

        it("explains cells that clash", () => {
            const problems = problemsOf(
                spec({
                    groups: [{ id: "g", label: "Group" }],
                    nodes: [
                        placed("a", 0, 0, "g"),
                        placed("b", 0, 2, "g"),
                        placed("x", 0, 1),
                        placed("y", 0, 1),
                        { ...node("z"), row: 3 },
                    ],
                }),
            ).join("\n");

            expect(problems).toContain('needs both "row" and "col"');
        });

        it("explains a group that covers a foreign node and two nodes in one cell", () => {
            const problems = problemsOf(
                spec({
                    groups: [{ id: "g", label: "Group" }],
                    nodes: [
                        placed("a", 0, 0, "g"),
                        placed("b", 0, 2, "g"),
                        placed("x", 0, 1),
                        placed("y", 0, 1),
                    ],
                }),
            ).join("\n");

            expect(problems).toContain('covers node "x"');
            expect(problems).toContain("both sit at row 0 col 1");
        });

        it("asks for row and col on every node or on none", () => {
            const problems = problemsOf(spec({ nodes: [placed("a", 0, 0), node("b")] })).join("\n");

            expect(problems).toContain("Give them to every node or to none");
        });
    });
});

describe("node and line looks", () => {
    const placedNode = (id: string, row: number, col: number, extra = {}) => ({
        id,
        label: id,
        icon: "box",
        row,
        col,
        ...extra,
    });
    const dataOf = (diagram: ReturnType<typeof buildDiagramFromSpec>, id: string) => {
        const found = diagram.nodes.find((item) => item.id === id);
        return found as ComponentNode;
    };

    it("turns layout, frame and size into the look of a node", () => {
        const diagram = buildDiagramFromSpec(
            spec({
                nodes: [
                    placedNode("card", 0, 0),
                    placedNode("icon", 0, 1, { layout: "icon", frame: "plain", size: "lg" }),
                    placedNode("text", 0, 2, { layout: "text", frame: "dashed" }),
                    placedNode("inline", 0, 3, { layout: "inline", frame: "outline" }),
                    placedNode("round", 0, 4, { frame: "circle" }),
                ],
            }),
        );

        expect(dataOf(diagram, "card").data).toMatchObject({
            layout: "vertical",
            shape: "rectangle",
        });
        expect(dataOf(diagram, "icon").data).toMatchObject({
            layout: "icon-only",
            shape: "none",
            appearance: { iconSize: "lg" },
        });
        expect(dataOf(diagram, "icon").width).toBe(88);
        expect(dataOf(diagram, "text").data).toMatchObject({
            layout: "text-only",
            appearance: { borderStyle: "dashed" },
        });
        expect(dataOf(diagram, "inline").data).toMatchObject({
            layout: "horizontal",
            appearance: { backgroundTransparent: true },
        });
        expect(dataOf(diagram, "round").data).toMatchObject({ shape: "circle" });
        expect(dataOf(diagram, "round").width).toBe(dataOf(diagram, "round").height);
    });

    it("keeps every node of a row centred on the same line so lines run straight", () => {
        const diagram = buildDiagramFromSpec(
            spec({
                nodes: [
                    placedNode("a", 0, 0, { layout: "icon", frame: "plain" }),
                    placedNode("b", 0, 1),
                    placedNode("c", 0, 2, { layout: "inline" }),
                ],
                edges: [
                    { from: "a", to: "b" },
                    { from: "b", to: "c" },
                ],
            }),
        );
        const centres = ["a", "b", "c"].map((id) => {
            const item = diagram.nodes.find((entry) => entry.id === id)!;
            return item.position.y + (item.height ?? 0) / 2;
        });

        expect(new Set(centres).size).toBe(1);
        expect(diagram.edges.every((edge) => edge.data?.line.bendPoints.length === 0)).toBe(true);
    });

    it("puts a node on a half row midway between the two rows it serves", () => {
        const diagram = buildDiagramFromSpec(
            spec({
                nodes: [placedNode("a", 0, 0), placedNode("b", 1, 0), placedNode("c", 0.5, 1)],
                edges: [
                    { from: "a", to: "c" },
                    { from: "b", to: "c" },
                ],
            }),
        );
        const centre = (id: string) => {
            const item = diagram.nodes.find((entry) => entry.id === id)!;
            return item.position.y + (item.height ?? 0) / 2;
        };

        expect(centre("c")).toBeCloseTo((centre("a") + centre("b")) / 2, 0);
    });

    it("keeps a node as far from the part above as from the part below", () => {
        const diagram = buildDiagramFromSpec(
            spec({
                nodes: [
                    placedNode("a", 0, 0),
                    placedNode("b", 2, 0),
                    placedNode("c", 1, 1),
                    placedNode("d", 2, 1),
                    placedNode("e", 3, 1),
                ],
                edges: [
                    { from: "a", to: "c" },
                    { from: "b", to: "c" },
                    { from: "d", to: "e", label: "a long label that needs room" },
                ],
            }),
        );
        const centre = (id: string) => {
            const item = diagram.nodes.find((entry) => entry.id === id)!;
            return item.position.y + (item.height ?? 0) / 2;
        };

        expect(centre("c") - centre("a")).toBeCloseTo(centre("b") - centre("c"), 0);
    });

    it("rejects a half step that lands on a neighbour", () => {
        expect(() =>
            buildDiagramFromSpec(
                spec({
                    nodes: [placedNode("a", 0, 0), placedNode("b", 1, 0), placedNode("c", 0.5, 0)],
                    edges: [{ from: "a", to: "b" }],
                }),
            ),
        ).toThrow(/closer than one cell/);
    });

    it("rejects a row that is not a whole or half number", () => {
        expect(() =>
            buildDiagramFromSpec(
                spec({
                    nodes: [placedNode("a", 0, 0), placedNode("b", 0.3, 1)],
                    edges: [{ from: "a", to: "b" }],
                }),
            ),
        ).toThrow(/whole or half number/);
    });

    it("sets the width and the head of a line", () => {
        const diagram = buildDiagramFromSpec(
            spec({
                nodes: [placedNode("a", 0, 0), placedNode("b", 0, 1)],
                edges: [{ from: "a", to: "b", width: 3, head: "dot", arrow: "both" }],
            }),
        );

        expect(diagram.edges[0]?.data?.line).toMatchObject({
            width: 3,
            startMarker: "circle",
            endMarker: "circle",
        });
    });

    it("spaces a grid by the chosen spacing", () => {
        const width = (spacing: string) => {
            const diagram = buildDiagramFromSpec(
                spec({
                    spacing,
                    nodes: [placedNode("a", 0, 0), placedNode("b", 0, 1)],
                }),
            );
            const [a, b] = [diagram.nodes[0]!, diagram.nodes[1]!];
            return b.position.x - (a.position.x + (a.width ?? 0));
        };

        expect(width("compact")).toBeLessThan(width("normal"));
        expect(width("normal")).toBeLessThan(width("spacious"));
    });

    it("rejects an unknown look with the allowed words", () => {
        const problems = (() => {
            try {
                buildDiagramFromSpec(
                    spec({ nodes: [{ id: "a", label: "a", layout: "wide", frame: "glass" }] }),
                );
            } catch (error) {
                return (error as ArkoSpecError).problems.join("\n");
            }
            return "";
        })();

        expect(problems).toContain('"layout" must be one of "stack", "inline", "text", "icon"');
        expect(problems).toContain('"frame" must be one of "card", "outline"');
    });
});
