import { describe, expect, it } from "vitest";
import { ArkoSpecError, buildDiagramFromSpec } from "./arko-spec";

const base = {
    format: "arko-spec",
    version: 1,
    nodes: [
        { id: "a", label: "A" },
        { id: "b", label: "B" },
    ],
};

function build(edge: Record<string, unknown>) {
    const diagram = buildDiagramFromSpec({ ...base, edges: [{ from: "a", to: "b", ...edge }] });
    return diagram.edges[0]!.data!;
}

function problems(value: unknown) {
    try {
        buildDiagramFromSpec(value);
    } catch (error) {
        return (error as ArkoSpecError).problems.join("\n");
    }
    return "";
}

describe("rich line options", () => {
    it("sets the full animation of a line", () => {
        const data = build({
            animation: { mode: "text", speed: "fast", text: "ORDER", color: "#ff0000" },
        });

        expect(data.animation).toMatchObject({
            enabled: true,
            mode: "text",
            speed: "fast",
            text: "ORDER",
            color: "#ff0000",
        });
    });

    it("keeps a dash animation for the short animated flag", () => {
        expect(build({ animated: true }).animation).toMatchObject({ enabled: true, mode: "dash" });
        expect(build({}).animation.enabled).toBe(false);
    });

    it("applies a named relationship and lets explicit heads win", () => {
        const inheritance = build({ relationship: "inheritance" });
        expect(inheritance.line).toMatchObject({ startMarker: "none", endMarker: "triangle-open" });

        const dependency = build({ relationship: "dependency" });
        expect(dependency.line).toMatchObject({ style: "dashed", endMarker: "arrow" });

        const custom = build({ relationship: "composition", endHead: "crow-many" });
        expect(custom.line).toMatchObject({ startMarker: "diamond", endMarker: "crow-many" });

        const table = build({ relationship: "one-to-many" });
        expect(table.line).toMatchObject({ startMarker: "crow-one", endMarker: "crow-zero-many" });
    });

    it("takes hex colors, notes and multiplicities", () => {
        const data = build({
            color: "#2563eb",
            labelColor: "#111111",
            metadata: "owner: payments",
            fromMultiplicity: "1",
            toMultiplicity: "0..*",
        });

        expect(data.line.color).toBe("#2563eb");
        expect(data.labelColor).toBe("#111111");
        expect(data.metadata).toBe("owner: payments");
        expect(data.line).toMatchObject({ startMultiplicity: "1", endMultiplicity: "0..*" });
    });

    it("reports a bad option with the allowed words", () => {
        const text = problems({
            ...base,
            edges: [
                {
                    from: "a",
                    to: "b",
                    startHead: "blob",
                    relationship: "friends",
                    animation: { mode: "spin" },
                    color: "#12",
                },
            ],
        });

        expect(text).toContain('"startHead" must be one of');
        expect(text).toContain('"relationship" must be one of');
        expect(text).toContain('"mode" must be one of "icon", "text", "dash"');
        expect(text).toContain("hex color");
    });
});

describe("rich node options", () => {
    const withNode = (node: Record<string, unknown>) =>
        buildDiagramFromSpec({
            ...base,
            nodes: [
                { id: "a", label: "A", ...node },
                { id: "b", label: "B" },
            ],
            edges: [],
        });
    const dataOf = (diagram: ReturnType<typeof withNode>, id: string) => {
        const node = diagram.nodes.find((item) => item.id === id)!;
        return node.type === "component" ? node.data : null;
    };

    it("sets custom colors, border, shadow and text of a node", () => {
        const data = dataOf(
            withNode({
                style: {
                    fill: "#fef3c7",
                    border: "#b45309",
                    borderStyle: "dashed",
                    borderWidth: 3,
                    shadow: true,
                    textColor: "#78350f",
                    textSize: "lg",
                    textWeight: "bold",
                    iconColor: "#b45309",
                    iconBackground: "transparent",
                    iconSize: "sm",
                },
            }),
            "a",
        )!;

        expect(data.appearance).toMatchObject({
            backgroundColor: "#fef3c7",
            borderColor: "#b45309",
            borderStyle: "dashed",
            borderWidth: 3,
            shadow: true,
            textColor: "#78350f",
            textSize: "lg",
            textWeight: "bold",
            iconColor: "#b45309",
            iconBackgroundTransparent: true,
            iconSize: "sm",
        });
    });

    it("locks a node so it cannot be dragged", () => {
        const diagram = withNode({ locked: true });

        expect(dataOf(diagram, "a")!.locked).toBe(true);
        expect(diagram.nodes.find((node) => node.id === "a")!.draggable).toBe(false);
        expect(diagram.nodes.find((node) => node.id === "b")!.draggable).toBe(true);
    });

    it("places nodes by pixels and keeps the places", () => {
        const diagram = buildDiagramFromSpec({
            ...base,
            nodes: [
                { id: "a", label: "A", x: 40, y: 80, width: 160, height: 96 },
                { id: "b", label: "B", x: 400, y: 80 },
            ],
            edges: [{ from: "a", to: "b" }],
        });
        const [a, b] = diagram.nodes;

        expect(a.position).toEqual({ x: 40, y: 80 });
        expect([a.width, a.height]).toEqual([160, 96]);
        expect(b.position).toEqual({ x: 400, y: 80 });
        expect(diagram.edges[0]!.sourceHandle).toBeTruthy();
    });

    it("needs every node placed by pixels or none", () => {
        const text = problems({
            ...base,
            nodes: [
                { id: "a", label: "A", x: 0, y: 0 },
                { id: "b", label: "B" },
            ],
        });

        expect(text).toContain('Some nodes have "x" and "y" and others do not');
    });

    it("styles a group and locks what is inside it", () => {
        const diagram = buildDiagramFromSpec({
            ...base,
            groups: [{ id: "g", label: "G", description: "Edge", transparent: true, locked: true }],
            nodes: [
                { id: "a", label: "A", group: "g" },
                { id: "b", label: "B" },
            ],
            edges: [],
        });
        const group = diagram.nodes.find((node) => node.id === "g")!;

        expect(group.type === "group" && group.data).toMatchObject({
            description: "Edge",
            transparent: true,
            locked: true,
        });
        expect(diagram.nodes.find((node) => node.id === "a")!.draggable).toBe(false);
    });

    it("rejects a wrong style value", () => {
        const text = problems({
            ...base,
            nodes: [{ id: "a", label: "A", style: { fill: "red", borderWidth: 9, shape: "x" } }],
        });

        expect(text).toContain("hex color");
        expect(text).toContain('"borderWidth" must be 1, 2 or 3');
        expect(text).toContain('unknown field "shape"');
    });
});

describe("shapes and text notes", () => {
    const build2 = (nodes: Record<string, unknown>[], edges: Record<string, unknown>[] = []) =>
        buildDiagramFromSpec({ ...base, nodes, edges });

    it("draws a shape with its text and look", () => {
        const diagram = build2([
            {
                id: "db",
                shape: "database",
                label: "Orders",
                color: "blue",
                fontSize: "lg",
                align: "left",
                bold: true,
                style: { fill: "#e0f2fe", border: "#0369a1", borderStyle: "dotted", shadow: true },
            },
            { id: "q", kind: "shape", shape: "queue", label: "Jobs" },
        ]);
        const db = diagram.nodes.find((node) => node.id === "db")!;

        expect(db.type).toBe("shape");
        expect(db.type === "shape" && db.data).toMatchObject({
            kind: "database",
            text: "Orders",
            preset: "blue",
            fontSize: "lg",
            align: "left",
            bold: true,
            backgroundColor: "#e0f2fe",
            borderColor: "#0369a1",
            borderStyle: "dotted",
            shadow: true,
        });
        expect(diagram.nodes.find((node) => node.id === "q")!.type).toBe("shape");
    });

    it("connects a shape to a component with a line", () => {
        const diagram = build2(
            [
                { id: "a", label: "API" },
                { id: "s", shape: "diamond", label: "Valid?" },
            ],
            [{ from: "a", to: "s" }],
        );

        expect(diagram.edges).toHaveLength(1);
        expect(diagram.edges[0]!.targetHandle).toBeTruthy();
    });

    it("keeps a note as a text and refuses lines to it", () => {
        const diagram = build2([
            { id: "a", label: "API" },
            { id: "n", kind: "text", label: "Runs every night" },
        ]);
        const note = diagram.nodes.find((node) => node.id === "n")!;

        expect(note.type === "shape" && note.data).toMatchObject({
            kind: "text",
            text: "Runs every night",
        });

        const text = problems({
            ...base,
            nodes: [
                { id: "a", label: "API" },
                { id: "n", kind: "text", label: "Note" },
            ],
            edges: [{ from: "a", to: "n" }],
        });
        expect(text).toContain("A text has no connection points");
    });

    it("rejects component fields on a shape and shape fields on a component", () => {
        const text = problems({
            ...base,
            nodes: [
                { id: "s", shape: "ellipse", label: "S", icon: "server", layout: "stack" },
                { id: "c", label: "C", fontSize: "lg" },
            ],
        });

        expect(text).toContain('has no "icon"');
        expect(text).toContain('has no "layout"');
        expect(text).toContain('has no "fontSize"');
    });
});

describe("classes and tables", () => {
    const base = { format: "arko-spec", version: 1 };
    it("builds a uml class from one line members", () => {
        const file = buildDiagramFromSpec({
            ...base,
            nodes: [
                {
                    id: "a",
                    label: "Account",
                    class: {
                        type: "abstract",
                        fields: [
                            "- id: string",
                            { visibility: "public", signature: "name: string" },
                        ],
                        methods: ["+ static create(): Account"],
                    },
                },
                { id: "b", label: "Status", class: { type: "enum", values: ["ACTIVE", "CLOSED"] } },
            ],
            edges: [{ from: "a", to: "b", relationship: "association" }],
        });
        const a = file.nodes.find((n) => n.id === "a")!;
        expect(a.type === "component" && a.data.umlClass?.kind).toBe("abstract");
        expect(a.type === "component" && a.data.umlClass?.fields).toHaveLength(2);
        expect(a.type === "component" && a.data.umlClass?.methods[0].static).toBe(true);
        const b = file.nodes.find((n) => n.id === "b")!;
        expect(b.type === "component" && b.data.umlClass?.values).toEqual(["ACTIVE", "CLOSED"]);
    });
    it("builds tables with column lines and foreign keys", () => {
        const file = buildDiagramFromSpec({
            ...base,
            nodes: [
                {
                    id: "users",
                    label: "users",
                    table: { columns: ["id uuid pk", "email varchar(255) nn uq"] },
                },
                {
                    id: "orders",
                    label: "orders",
                    table: {
                        columns: ["id uuid pk", { name: "user_id", type: "uuid", notNull: true }],
                        indexes: [{ columns: ["user_id"] }],
                    },
                },
            ],
            edges: [
                {
                    from: "orders",
                    to: "users",
                    fromColumn: "user_id",
                    toColumn: "id",
                    onDelete: "cascade",
                },
            ],
        });
        const edge = file.edges[0];
        expect(edge.sourceHandle).toMatch(/^column:/);
        expect(edge.data?.foreignKey?.owner).toBe("source");
        expect(edge.data?.foreignKey?.onDelete).toBe("Cascade");
        expect(edge.data?.line.endMarker).toBe("crow-one");
        expect(edge.data?.line.startMarker).toBe("crow-zero-many");
        const orders = file.nodes.find((n) => n.id === "orders")!;
        expect(orders.type === "component" && orders.data.dbTable?.columns[1].foreignKey).toBe(
            true,
        );
    });
    it("reports bad classes and columns", () => {
        expect(() =>
            buildDiagramFromSpec({
                ...base,
                nodes: [
                    { id: "a", label: "A", table: { columns: ["id uuid pk"] } },
                    { id: "b", label: "B", class: { fields: [5] } },
                ],
                edges: [{ from: "a", to: "b", fromColumn: "idd" }],
            }),
        ).toThrow(/must be a text|does not have|needs "b"/);
    });
});

describe("class hierarchies", () => {
    it("joins children to the parent through its bottom side", () => {
        const file = buildDiagramFromSpec({
            format: "arko-spec",
            version: 1,
            nodes: [
                { id: "p", row: 0, col: 1, label: "Shape", class: { type: "abstract" } },
                { id: "a", row: 1, col: 0, label: "Circle", class: {} },
                { id: "b", row: 1, col: 1, label: "Square", class: {} },
                { id: "c", row: 1, col: 2, label: "Line", class: {} },
            ],
            edges: ["a", "b", "c"].map((from) => ({ from, to: "p", relationship: "inheritance" })),
        });
        for (const edge of file.edges) {
            expect(edge.sourceHandle).toBe("top");
            expect(edge.targetHandle).toBe("bottom");
        }
    });
});

const sequenceNode = {
    id: "checkout",
    kind: "sequence",
    label: "Checkout",
    sequence: {
        numbered: true,
        participants: [
            { id: "user", label: "Customer", shape: "actor" },
            { id: "web", label: "Web App", icon: "globe" },
            { id: "pay", label: "Payments", color: "violet" },
        ],
        messages: [
            { from: "user", to: "web", label: "Place order" },
            { from: "web", to: "pay", label: "Charge card" },
            {
                fragment: "alt",
                label: "accepted",
                messages: [{ from: "pay", to: "web", label: "paid", type: "reply" }],
                else: [
                    {
                        label: "declined",
                        messages: [{ from: "pay", to: "web", label: "declined", type: "reply" }],
                    },
                ],
            },
            { note: "Stock is held for ten minutes", over: ["web", "pay"] },
            { from: "web", to: "user", label: "Show result", type: "reply" },
        ],
    },
};

describe("sequence nodes", () => {
    const spec = (nodes: unknown[], extra: object = {}) => ({
        format: "arko-spec",
        version: 1,
        nodes,
        ...extra,
    });

    it("builds a block sized by its content inside a group next to a component", () => {
        const diagram = buildDiagramFromSpec(
            spec(
                [
                    { ...sequenceNode, group: "g" },
                    { id: "api", label: "API" },
                ],
                {
                    groups: [{ id: "g", label: "Flows" }],
                    edges: [],
                },
            ),
        );
        const node = diagram.nodes.find((item) => item.id === "checkout");
        expect(node?.type).toBe("sequence");
        expect(node?.parentId).toBe("g");
        expect(node!.width).toBeGreaterThan(300);
    });

    it("names the place of a participant that is not listed", () => {
        const broken = structuredClone(sequenceNode);
        const fragment = broken.sequence.messages[2] as {
            else: { messages: { to: string }[] }[];
        };
        fragment.else[0]!.messages[0]!.to = "bank";
        expect(problems(spec([broken]))).toContain('messages[2] else[0] messages[0] field "to"');
    });

    it("refuses lines to the block and sizes on it", () => {
        const nodes = [sequenceNode, { id: "api", label: "API" }];
        expect(problems(spec(nodes, { edges: [{ from: "api", to: "checkout" }] }))).toContain(
            "points at the sequence",
        );
        expect(problems(spec([{ ...sequenceNode, width: 400 }]))).toContain('has no "width"');
        expect(problems(spec([{ id: "s", label: "S", kind: "sequence" }]))).toContain(
            'needs a "sequence" object',
        );
    });
});
