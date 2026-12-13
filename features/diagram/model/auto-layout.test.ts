import { describe, expect, it } from "vitest";
import { createConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.factory";
import { createComponentNode } from "@/features/diagram/nodes/component/component-node.factory";
import { createGroupNode } from "@/features/diagram/nodes/group/group-node.factory";
import { getAbsolutePosition } from "@/features/diagram/nodes/group/group-selection";
import {
    autoLayoutBest,
    autoLayoutDiagram,
    countEdgeCrossings,
    getAutoLayoutScope,
} from "./auto-layout";
import type { DiagramNode } from "./types";

function node(id: string, x = 0, y = 0): DiagramNode {
    return { ...createComponentNode({ x, y }), id, width: 160, height: 80 };
}

function link(source: string, target: string) {
    return createConnectionEdge({ source, target, sourceHandle: "right", targetHandle: "left" });
}

describe("auto layout", () => {
    it("flows a chain left to right with equal gaps", () => {
        const nodes = [node("a", 400, 300), node("b", 10, 10), node("c", 90, 500)];
        const result = autoLayoutDiagram(nodes, [link("a", "b"), link("b", "c")], "horizontal");
        const at = (id: string) => result.nodes.find((n) => n.id === id)!.position;

        expect(at("a").x).toBeLessThan(at("b").x);
        expect(at("b").x).toBeLessThan(at("c").x);
        expect(at("a").y).toBe(at("b").y);
        // the whole layout starts on the grid and gaps between columns are identical
        expect(at("a").x % 16).toBe(0);
        expect(at("b").x - (at("a").x + 160)).toBe(at("c").x - (at("b").x + 160));
    });

    it("flows top to bottom and survives cycles", () => {
        const nodes = [node("a"), node("b")];
        const result = autoLayoutDiagram(nodes, [link("a", "b"), link("b", "a")], "vertical");
        const at = (id: string) => result.nodes.find((n) => n.id === id)!.position;

        expect(at("a").y).toBeLessThan(at("b").y);
    });

    it("stacks unconnected clusters without overlap", () => {
        const nodes = [node("a"), node("b"), node("c")];
        const result = autoLayoutDiagram(nodes, [link("a", "b")], "horizontal");
        const c = result.nodes.find((n) => n.id === "c")!.position;
        const a = result.nodes.find((n) => n.id === "a")!.position;

        expect(Math.abs(c.y - a.y)).toBeGreaterThanOrEqual(80);
    });

    it("keeps locked nodes in place and resets edge bends", () => {
        const locked = node("a", 640, 320);
        locked.data = { ...locked.data, locked: true };
        const edge = link("a", "b");
        edge.data!.line.bendPoints = [{ x: 1, y: 2 }];
        const result = autoLayoutDiagram([locked, node("b")], [edge], "horizontal");

        expect(result.nodes.find((n) => n.id === "a")!.position).toEqual({ x: 640, y: 320 });
        expect(result.edges[0].data!.line.bendPoints).toEqual([]);
    });

    it("lays out inside groups and keeps children enclosed", () => {
        const group = {
            ...createGroupNode({ position: { x: 0, y: 0 }, width: 600, height: 400 }),
            id: "g",
        };
        const inA = { ...node("a", 40, 60), parentId: "g" };
        const inB = { ...node("b", 40, 260), parentId: "g" };
        const outside = node("x", 900, 40);
        const result = autoLayoutDiagram(
            [group, inA, inB, outside],
            [link("a", "b"), link("x", "a")],
            "horizontal",
        );
        const byId = new Map(result.nodes.map((n) => [n.id, n]));
        const g = byId.get("g")!;
        const a = byId.get("a")!;
        const b = byId.get("b")!;

        expect(a.position.x).toBeLessThan(b.position.x);
        for (const child of [a, b]) {
            const abs = getAbsolutePosition(child, byId);
            const gAbs = getAbsolutePosition(g, byId);
            expect(abs.x).toBeGreaterThanOrEqual(gAbs.x);
            expect(abs.x + 160).toBeLessThanOrEqual(gAbs.x + g.width!);
        }
        // x feeds the group, so it sits to the left of it
        expect(byId.get("x")!.position.x + 160).toBeLessThanOrEqual(g.position.x);
    });

    it("spaces siblings evenly and picks the centre of the facing side", () => {
        const nodes = [node("hub"), node("a"), node("b"), node("c")];
        const edges = [link("hub", "a"), link("hub", "b"), link("hub", "c")];
        const result = autoLayoutDiagram(nodes, edges, "horizontal", "normal");
        const ys = ["a", "b", "c"]
            .map((id) => result.nodes.find((n) => n.id === id)!.position.y)
            .sort((x, y) => x - y);

        expect(ys[1] - (ys[0] + 80)).toBe(ys[2] - (ys[1] + 80));
        expect(result.edges.map((e) => e.targetHandle)).toEqual(["left", "left", "left"]);
        // edges leaving the same side all use that side's centre point
        expect(result.edges.map((e) => e.sourceHandle)).toEqual(["right", "right", "right"]);
        // the hub sits level with the middle child, so that line is straight
        const hub = result.nodes.find((n) => n.id === "hub")!.position;
        expect(hub.y).toBe(ys[1]);
    });

    it("uses vertical sides for a top-to-bottom flow and a larger gap when spacious", () => {
        const nodes = [node("a"), node("b")];
        const edges = [link("a", "b")];
        const tight = autoLayoutDiagram(nodes, edges, "vertical", "compact");
        const wide = autoLayoutDiagram(nodes, edges, "vertical", "spacious");
        const gap = (r: typeof tight) =>
            r.nodes.find((n) => n.id === "b")!.position.y -
            (r.nodes.find((n) => n.id === "a")!.position.y + 80);

        expect(tight.edges[0].sourceHandle).toBe("bottom");
        expect(tight.edges[0].targetHandle).toBe("top");
        expect(gap(wide)).toBeGreaterThan(gap(tight));
    });

    it("picks the direction whose shape is closest to a landscape screen", () => {
        const chain = [node("a"), node("b"), node("c")];
        const chainEdges = [link("a", "b"), link("b", "c")];
        const row = autoLayoutBest(chain, chainEdges).nodes;
        expect(row[0].position.y).toBe(row[2].position.y);

        const fan = ["a", "b", "c", "d", "e", "f"].map((id) => node(id));
        const fanEdges = ["b", "c", "d", "e", "f"].map((id) => link("a", id));
        const result = autoLayoutBest(fan, fanEdges).nodes;
        const at = (id: string) => result.find((n) => n.id === id)!.position;

        // five children side by side under the root, instead of a tall column
        expect(at("b").y).toBe(at("f").y);
        expect(at("a").y).toBeLessThan(at("b").y);
    });

    it("centres a parent between its children", () => {
        const nodes = [node("p"), node("a"), node("b")];
        const edges = [link("p", "a"), link("p", "b")];
        const result = autoLayoutDiagram(nodes, edges, "vertical").nodes;
        const centre = (id: string) => result.find((n) => n.id === id)!.position.x + 80;

        expect(centre("p")).toBe((centre("a") + centre("b")) / 2);
    });

    it("keeps nodes off the lane of an edge that skips a layer", () => {
        // a -> b -> c is a chain; a -> c skips b's layer, so b must leave room for it
        const nodes = [node("a"), node("b"), node("c")];
        const edges = [link("a", "b"), link("b", "c"), link("a", "c")];
        const result = autoLayoutDiagram(nodes, edges, "horizontal").nodes;
        const at = (id: string) => result.find((n) => n.id === id)!.position;

        // b and the straight a-c line are separated vertically
        expect(Math.abs(at("b").y - at("a").y)).toBeGreaterThanOrEqual(24);
        expect(at("a").x).toBeLessThan(at("b").x);
        expect(at("b").x).toBeLessThan(at("c").x);
    });

    describe("scoped to a selection", () => {
        const nodes = [
            node("a", 0, 0),
            node("b", 600, 400),
            node("c", 100, 700),
            node("x", 900, 50),
            node("y", 1200, 20),
        ];
        const edges = [link("a", "b"), link("b", "c"), link("x", "a"), link("x", "y")];

        it("only arranges the selected area and leaves the rest alone", () => {
            const scope = getAutoLayoutScope(nodes, ["a", "b", "c"]);
            const result = autoLayoutDiagram(nodes, edges, "horizontal", "normal", scope);
            const at = (id: string) => result.nodes.find((n) => n.id === id)!.position;

            expect(at("x")).toEqual({ x: 900, y: 50 });
            // the selection stays where it was (top-left of its bounding box)
            expect(Math.min(at("a").x, at("b").x, at("c").x)).toBe(0);
            expect(at("a").x).toBeLessThan(at("b").x);
            expect(at("b").x).toBeLessThan(at("c").x);
            // an edge that does not touch the selection keeps its connection points
            const untouched = result.edges.find((e) => e.target === "y")!;
            expect(untouched.sourceHandle).toBe("right");
        });

        it("falls back to the whole diagram for a single selected node", () => {
            expect(getAutoLayoutScope(nodes, ["a"])).toBeNull();
            expect(getAutoLayoutScope(nodes, [])).toBeNull();
            expect(getAutoLayoutScope(nodes, ["a", "b"])).toEqual(new Set(["a", "b"]));
        });

        it("arranges the inside of one selected group without moving it", () => {
            const group = {
                ...createGroupNode({ position: { x: 300, y: 200 }, width: 700, height: 500 }),
                id: "g",
            };
            const inner = [
                { ...node("i1", 32, 48), parentId: "g" },
                { ...node("i2", 400, 300), parentId: "g" },
                { ...node("i3", 32, 380), parentId: "g" },
            ];
            const all = [group, ...inner, node("out", 0, 0)];
            const scope = getAutoLayoutScope(all, ["g"]);
            const result = autoLayoutDiagram(
                all,
                [link("i1", "i2"), link("i2", "i3")],
                "horizontal",
                "normal",
                scope,
            );
            const byId = new Map(result.nodes.map((n) => [n.id, n]));
            const g = byId.get("g")!;

            expect(byId.get("out")!.position).toEqual({ x: 0, y: 0 });
            expect(byId.get("i1")!.position.x).toBeLessThan(byId.get("i2")!.position.x);
            expect(Math.abs(g.position.x - 300)).toBeLessThanOrEqual(1);
            expect(Math.abs(g.position.y - 200)).toBeLessThanOrEqual(1);
        });
    });
});

describe("auto layout options", () => {
    const nodes = [node("a"), node("b"), node("c"), node("d")];
    const edges = [link("a", "c"), link("a", "d"), link("b", "c"), link("b", "d")];

    it("honours a chosen direction and spacing", () => {
        const vertical = autoLayoutBest(nodes, edges, null, { direction: "vertical" });
        const at = (id: string) => vertical.nodes.find((n) => n.id === id)!.position;
        expect(at("a").y).toBeLessThan(at("c").y);

        const compact = autoLayoutBest(nodes, edges, null, {
            direction: "horizontal",
            spacing: "compact",
        });
        const spacious = autoLayoutBest(nodes, edges, null, {
            direction: "horizontal",
            spacing: "spacious",
        });
        const gap = (result: typeof compact) => {
            const find = (id: string) => result.nodes.find((n) => n.id === id)!.position.x;
            return find("c") - find("a");
        };
        expect(gap(spacious)).toBeGreaterThan(gap(compact));
    });

    it("counts crossings and removes them when a layout can", () => {
        const tangled = [
            node("a", 0, 0),
            node("b", 0, 200),
            node("c", 400, 0),
            node("d", 400, 200),
        ];
        const crossing = [link("a", "d"), link("b", "c")];
        expect(countEdgeCrossings(tangled, crossing)).toBe(1);

        const result = autoLayoutBest(tangled, crossing);
        expect(countEdgeCrossings(result.nodes, result.edges)).toBe(0);
    });

    it("leaves room between nodes for a connection's label and multiplicities", () => {
        const plain = link("a", "b");
        const labelled = link("a", "b");
        labelled.data!.label = "HTTPs / gRPC";
        labelled.data!.line.startMultiplicity = "1..*";
        labelled.data!.line.endMultiplicity = "0..1";
        const gap = (edge: typeof plain) => {
            const { nodes } = autoLayoutDiagram([node("a"), node("b")], [edge], "horizontal");
            const at = (id: string) => nodes.find((n) => n.id === id)!.position.x;
            return at("b") - (at("a") + 160);
        };

        expect(gap(plain)).toBe(112);
        expect(gap(labelled)).toBeGreaterThan(112 + 16);
    });

    it("keeps compact, normal and spacious apart when a connection has a label", () => {
        const labelled = link("a", "b");
        labelled.data!.label = "HTTPs / gRPC";
        labelled.data!.line.startMultiplicity = "1..*";
        labelled.data!.line.endMultiplicity = "0..1";
        const gap = (spacing: "compact" | "normal" | "spacious") => {
            const { nodes } = autoLayoutDiagram(
                [node("a"), node("b")],
                [labelled],
                "horizontal",
                spacing,
            );
            const at = (id: string) => nodes.find((n) => n.id === id)!.position.x;
            return at("b") - (at("a") + 160);
        };

        expect(gap("compact")).toBeLessThan(gap("normal"));
        expect(gap("normal")).toBeLessThan(gap("spacious"));
        // even compact leaves the text more than its own length
        expect(gap("compact")).toBeGreaterThan(160);
    });
});
