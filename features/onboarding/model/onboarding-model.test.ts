import { describe, expect, it } from "vitest";
import { fitGroupsToChildren } from "@/features/diagram/nodes/group/group-selection";
import {
    besideLast,
    createStarterContent,
    isUntouchedStarter,
    STARTER_LAST_ID,
} from "./starter-diagram";
import { padBox, placeCard, unionBox } from "./tour-geometry";
import { findAddedNode, findConnection, isCustomized } from "./tour-progress";

const screen = { width: 1000, height: 800 };
const card = { width: 300, height: 200 };

describe("starter diagram", () => {
    it("connects every layer to the next one and is recognised until it changes", () => {
        const content = createStarterContent();
        expect(content.nodes.map((node) => node.data)).toMatchObject([
            { title: "Application" },
            { title: "Client" },
            { title: "Controller" },
            { title: "Service" },
            { title: "Repository" },
        ]);
        const [application, , ...grouped] = content.nodes;
        expect(grouped.every((node) => node.parentId === application.id)).toBe(true);
        // The group keeps its size once the editor fits groups to what they hold
        expect(fitGroupsToChildren(content.nodes)).toBe(content.nodes);
        expect(content.edges.map((edge) => edge.data?.animation)).toMatchObject(
            Array(3).fill({ enabled: true, mode: "dash" }),
        );
        expect(isUntouchedStarter(content)).toBe(true);
        expect(isUntouchedStarter({ ...content, edges: [] })).toBe(false);
        expect(isUntouchedStarter({ nodes: [], edges: [] })).toBe(false);
    });
});

describe("node beside the last layer", () => {
    it("shares the middle line of the last layer so the arrow is straight", () => {
        const last = createStarterContent().nodes.at(-1)!;
        const node = { position: { x: 0, y: 0 }, width: 144, height: 160 };
        const position = besideLast(last, node);
        expect(position.y + node.height / 2).toBe(last.position.y + last.height! / 2);
        expect(position.x).toBe(last.position.x + last.width! + 72);
    });
});

describe("tour progress", () => {
    it("follows the added node through every step", () => {
        const before = createStarterContent();
        const known = new Set(before.nodes.map((node) => node.id));
        expect(findAddedNode(before, known)).toBeNull();

        const node = { ...before.nodes[1], id: "new" };
        const graph = { nodes: [...before.nodes, node], edges: before.edges };
        expect(findAddedNode(graph, known)?.id).toBe("new");
        expect(findConnection(graph, "new")).toBeUndefined();

        const edge = { ...before.edges[0], id: "edge", source: STARTER_LAST_ID, target: "new" };
        expect(findConnection({ ...graph, edges: [edge] }, "new")).toBe(edge);

        expect(isCustomized(graph, "new", node.data)).toBe(false);
        const renamed = structuredClone(node);
        expect(isCustomized({ ...graph, nodes: [renamed] }, "new", node.data)).toBe(true);
    });
});

describe("tour geometry", () => {
    it("joins and pads boxes", () => {
        expect(unionBox([])).toBeNull();
        expect(
            unionBox([
                { x: 10, y: 20, width: 30, height: 30 },
                { x: 100, y: 0, width: 50, height: 10 },
            ]),
        ).toEqual({ x: 10, y: 0, width: 140, height: 50 });
        expect(padBox({ x: 10, y: 10, width: 10, height: 10 }, 5)).toEqual({
            x: 5,
            y: 5,
            width: 20,
            height: 20,
        });
    });

    it("uses the first side with room and stays on the screen", () => {
        const target = { x: 10, y: 10, width: 100, height: 50 };
        expect(placeCard(target, card, screen, ["left", "right"])).toEqual({ x: 126, y: 12 });
        expect(placeCard(target, card, screen, ["bottom"])).toEqual({ x: 12, y: 76 });
        const panel = { x: 600, y: 60, width: 380, height: 720 };
        expect(placeCard(panel, card, screen, ["left"])).toEqual({ x: 284, y: 580 });
        const full = { x: 0, y: 0, width: 1000, height: 800 };
        expect(placeCard(full, card, screen, ["left", "bottom"])).toEqual({ x: 350, y: 568 });
        expect(placeCard(null, card, screen, ["left"])).toEqual({ x: 350, y: 568 });
    });
});
