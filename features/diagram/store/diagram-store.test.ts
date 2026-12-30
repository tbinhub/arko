import { NodeChangeset } from "@xyflow/react";
import { describe, expect, it } from "vitest";
import { createDiagramDocument } from "@/features/diagram/model/templates";
import { createComponentNodeData } from "@/features/diagram/nodes/component/component-node.factory";
import type { DiagramNode } from "@/features/diagram/model/types";
import { createDiagramStore } from "@/features/diagram/store/diagram-store";
import {
    parseDiagramSelection,
    serializeDiagramSelection,
} from "@/features/diagram/model/diagram-clipboard";

describe("diagram store", () => {
    it("updates diagram metadata and viewport", () => {
        const store = createDiagramStore(createDiagramDocument("test"));

        store.getState().setTitle("System overview");
        store.getState().setViewport({ x: 32, y: 48, zoom: 0.8 });

        expect(store.getState().document.title).toBe("System overview");
        expect(store.getState().document.viewport).toEqual({ x: 32, y: 48, zoom: 0.8 });
    });

    it("adds a shape beside a shape and never beside a text", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const shapeId = store.getState().addShapeNode("ellipse", { x: 0, y: 0 });
        const textId = store.getState().addShapeNode("text", { x: 0, y: 400 });

        const added = store.getState().addConnectedNode(shapeId, "bottom");
        const none = store.getState().addConnectedNode(textId, "bottom");

        const node = store.getState().document.nodes.find((item) => item.id === added);
        expect(node?.type).toBe("shape");
        expect(node?.type === "shape" && node.data.kind).toBe("ellipse");
        expect(none).toBeNull();
        const edge = store.getState().document.edges[0];
        expect(edge.sourceHandle).toBe("bottom");
        expect(edge.targetHandle).toBe("top");
    });

    it("adds a node beside another one with the line that joins them", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const sourceId = store
            .getState()
            .addComponentNode(
                createComponentNodeData({ title: "Source", appearance: { preset: "blue" } }),
                { x: 0, y: 0 },
            );
        const source = store.getState().document.nodes[0];

        const first = store.getState().addConnectedNode(sourceId, "right");
        const second = store.getState().addConnectedNode(sourceId, "right");
        const nodes = store.getState().document.nodes;
        const firstNode = nodes.find((node) => node.id === first)!;
        const secondNode = nodes.find((node) => node.id === second)!;

        expect(firstNode.position.x).toBe((source.width ?? 0) + 140);
        expect(firstNode.data).toMatchObject({ appearance: { preset: "blue" } });
        // Two nodes in a row sit either side of the middle of the source
        const height = source.height ?? 0;
        expect(secondNode.position.x).toBe(firstNode.position.x);
        expect(secondNode.position.y).toBeGreaterThan(firstNode.position.y);
        expect((firstNode.position.y + secondNode.position.y + (secondNode.height ?? 0)) / 2).toBe(
            height / 2,
        );
        expect(store.getState().document.edges).toMatchObject([
            { source: sourceId, target: first, sourceHandle: "right", targetHandle: "left" },
            { source: sourceId, target: second, sourceHandle: "right", targetHandle: "left" },
        ]);
        expect(store.getState().selectedNodeIds).toEqual([second]);
        // The first line is square and the next ones copy it
        const [firstEdge, secondEdge] = store.getState().document.edges;
        expect(firstEdge.data.line.shape).toBe("smooth-step");
        expect(secondEdge.data.line).toEqual(firstEdge.data.line);

        store.getState().undo();

        expect(store.getState().document.nodes).toHaveLength(2);
        expect(store.getState().document.edges).toHaveLength(1);
    });

    it("manages component nodes as undoable graph transactions", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const nodeId = store.getState().addComponentNode(
            createComponentNodeData({
                title: "API gateway",
                description: "Public edge",
                icon: "network",
                appearance: {
                    preset: "blue",
                    shadow: true,
                },
            }),
            { x: 100, y: 120 },
        );

        expect(store.getState().document.nodes[0]).toMatchObject({
            id: nodeId,
            position: { x: 100, y: 120 },
            data: { title: "API gateway" },
        });

        const duplicateId = store.getState().duplicateComponentNode(nodeId);
        expect(duplicateId).not.toBeNull();
        expect(store.getState().document.nodes).toHaveLength(2);

        store.getState().deleteNode(nodeId);
        expect(store.getState().document.nodes.map(({ id }) => id)).toEqual([duplicateId]);

        store.getState().undo();
        expect(store.getState().document.nodes).toHaveLength(2);
        store.getState().redo();
        expect(store.getState().document.nodes.map(({ id }) => id)).toEqual([duplicateId]);
    });

    it("resets a component to the recommended size when its layout changes", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const nodeId = store
            .getState()
            .addComponentNode(createComponentNodeData({ layout: "vertical", shape: "circle" }), {
                x: 100,
                y: 120,
            });

        store.setState((state) => ({
            document: {
                ...state.document,
                nodes: state.document.nodes.map((node) =>
                    node.id === nodeId ? { ...node, width: 360, height: 180 } : node,
                ),
            },
        }));
        store.getState().setComponentNodeLayout(nodeId, "horizontal");

        expect(store.getState().document.nodes[0]).toMatchObject({
            width: 224,
            height: 72,
            data: { layout: "horizontal", shape: "rectangle" },
        });
    });

    it("fits a manually resized component without changing its content", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const nodeId = store
            .getState()
            .addComponentNode(
                createComponentNodeData({ title: "Payments", layout: "horizontal" }),
                { x: 100, y: 120 },
            );

        store.setState((state) => ({
            document: {
                ...state.document,
                nodes: state.document.nodes.map((node) =>
                    node.id === nodeId ? { ...node, width: 420, height: 160 } : node,
                ),
            },
        }));
        store.getState().fitComponentNode(nodeId);

        expect(store.getState().document.nodes[0]).toMatchObject({
            width: 224,
            height: 72,
            data: { title: "Payments", layout: "horizontal" },
        });
    });

    it("aligns and styles multiple selected components in one operation", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const firstId = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "API" }), { x: 100, y: 120 });
        const secondId = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "Database" }), {
                x: 420,
                y: 280,
            });

        store.setState((state) => ({
            document: {
                ...state.document,
                nodes: state.document.nodes.map((node) =>
                    node.id === firstId
                        ? { ...node, width: 160, height: 80 }
                        : { ...node, width: 240, height: 120 },
                ),
            },
        }));
        store.getState().setSelection([firstId, secondId], []);
        store.getState().alignSelectedComponents("right");

        const aligned = store.getState().document.nodes;
        expect(aligned.map((node) => node.position.x + node.width!)).toEqual([660, 660]);

        store.getState().updateSelectedComponentAppearance({ shadow: true, iconSize: "lg" });
        expect(
            store
                .getState()
                .document.nodes.filter((node) => node.type === "component")
                .map(({ data }) => ({
                    shadow: data.appearance.shadow,
                    iconSize: data.appearance.iconSize,
                })),
        ).toEqual([
            { shadow: true, iconSize: "lg" },
            { shadow: true, iconSize: "lg" },
        ]);
    });

    it("reorders and locks a component as undoable node operations", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const firstId = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "Client" }), { x: 80, y: 96 });
        const secondId = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "API" }), { x: 320, y: 96 });
        const thirdId = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "Database" }), {
                x: 560,
                y: 96,
            });

        store.getState().moveComponentNodeLayer(firstId, "front");
        expect(store.getState().document.nodes.map(({ id }) => id)).toEqual([
            secondId,
            thirdId,
            firstId,
        ]);

        store.getState().moveComponentNodeLayer(firstId, "backward");
        expect(store.getState().document.nodes.map(({ id }) => id)).toEqual([
            secondId,
            firstId,
            thirdId,
        ]);

        store.getState().toggleComponentNodeLock(firstId);
        expect(store.getState().document.nodes.find(({ id }) => id === firstId)).toMatchObject({
            draggable: false,
            data: { locked: true },
        });

        store.getState().undo();
        expect(store.getState().document.nodes.find(({ id }) => id === firstId)).toMatchObject({
            data: { locked: false },
        });
    });

    it("creates nested groups from nodes that share a parent", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const firstId = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "Client" }), { x: 100, y: 120 });
        const secondId = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "API" }), { x: 420, y: 280 });

        store.getState().setSelection([firstId, secondId], []);
        const innerGroupId = store.getState().groupSelection();
        expect(innerGroupId).not.toBeNull();
        expect(store.getState().document.nodes.find(({ id }) => id === innerGroupId)).toMatchObject(
            {
                type: "group",
                position: { x: 68, y: 72 },
                width: 608,
                height: 312,
                data: { title: "Group" },
            },
        );
        expect(store.getState().document.nodes.find(({ id }) => id === firstId)).toMatchObject({
            parentId: innerGroupId,
            position: { x: 32, y: 48 },
        });
        expect(store.getState().document.nodes.find(({ id }) => id === secondId)).toMatchObject({
            parentId: innerGroupId,
            position: { x: 352, y: 208 },
        });

        const thirdId = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "Database" }), { x: 800, y: 120 });
        store.getState().setSelection([innerGroupId!, thirdId], []);
        const outerGroupId = store.getState().groupSelection();

        expect(outerGroupId).not.toBeNull();
        expect(store.getState().document.nodes.find(({ id }) => id === innerGroupId)).toMatchObject(
            {
                parentId: outerGroupId,
                position: { x: 32, y: 48 },
            },
        );
        expect(store.getState().document.nodes.filter(({ type }) => type === "group")).toHaveLength(
            2,
        );

        store.getState().undo();
        const restoredGroup = store.getState().document.nodes.find(({ id }) => id === innerGroupId);
        expect(restoredGroup).toMatchObject({ position: { x: 68, y: 72 } });
        expect(restoredGroup?.parentId).toBeUndefined();
    });

    describe("group behaviors", () => {
        function setup() {
            const store = createDiagramStore(createDiagramDocument("test"));
            const add = (title: string, x: number, y: number) =>
                store.getState().addComponentNode(createComponentNodeData({ title }), { x, y });
            const nodeOf = (id: string | null) =>
                store.getState().document.nodes.find((node) => node.id === id);
            return { store, add, nodeOf };
        }

        it("groups nodes that live in different groups at their common ancestor", () => {
            const { store, add, nodeOf } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 100);
            const c = add("C", 800, 100);
            store.getState().setSelection([a, b], []);
            const inner = store.getState().groupSelection()!;

            // A (inside the group) + C (outside) => one new top-level group
            store.getState().setSelection([a, c], []);
            const outer = store.getState().groupSelection();
            expect(outer).not.toBeNull();
            expect(nodeOf(a)).toMatchObject({ parentId: outer });
            expect(nodeOf(c)).toMatchObject({ parentId: outer });
            expect(nodeOf(b)).toMatchObject({ parentId: inner });
            expect(nodeOf(outer)?.parentId).toBeUndefined();
        });

        it("moves the bend points of lines inside a group when the group moves", () => {
            const { store, add, nodeOf } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 300);
            store.getState().connect({
                source: a,
                target: b,
                sourceHandle: "right-center",
                targetHandle: "left-center",
            });
            const edge = store.getState().document.edges[0]!;
            const bends = [
                { x: 640, y: 140 },
                { x: 640, y: 340 },
            ];
            store.getState().updateConnectionEdge(edge.id, {
                ...edge.data,
                line: { ...edge.data.line, bendPoints: bends },
            });
            store.getState().setSelection([a, b], []);
            const group = store.getState().groupSelection()!;
            const start = nodeOf(group)!.position;

            store.getState().onNodesChange(
                new NodeChangeset<DiagramNode>([
                    {
                        id: group,
                        type: "position",
                        position: { x: start.x + 300, y: start.y + 40 },
                        dragging: true,
                    },
                ]),
            );
            expect(store.getState().document.edges[0]?.data.line.bendPoints).toEqual([
                { x: 940, y: 180 },
                { x: 940, y: 380 },
            ]);

            // Moving one end alone keeps the route where the user put it
            const child = nodeOf(a)!.position;
            store.getState().onNodesChange(
                new NodeChangeset<DiagramNode>([
                    {
                        id: a,
                        type: "position",
                        position: { x: child.x + 10, y: child.y },
                        dragging: true,
                    },
                ]),
            );
            expect(store.getState().document.edges[0]?.data.line.bendPoints).toEqual([
                { x: 940, y: 180 },
                { x: 940, y: 380 },
            ]);
        });

        it("removes a group that loses all its children", () => {
            const { store, add, nodeOf } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 100);
            const c = add("C", 800, 100);
            store.getState().setSelection([a, b], []);
            const inner = store.getState().groupSelection()!;
            // Selecting the children directly (not their group) regroups them and the old group
            // is left empty, so it is removed.
            store.getState().setSelection([a, b, c], []);
            const outer = store.getState().groupSelection()!;
            expect(nodeOf(inner)).toBeUndefined();
            expect(nodeOf(a)).toMatchObject({ parentId: outer });
            expect(nodeOf(c)).toMatchObject({ parentId: outer });
        });

        it("ungroups and keeps children where they were on the canvas", () => {
            const { store, add, nodeOf } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 100);
            store.getState().setSelection([a, b], []);
            const before = [nodeOf(a)!.position, nodeOf(b)!.position];
            const group = store.getState().groupSelection()!;
            const groupPosition = nodeOf(group)!.position;

            store.getState().setSelection([group], []);
            expect(store.getState().ungroupSelection().sort()).toEqual([a, b].sort());
            expect(nodeOf(group)).toBeUndefined();
            expect(nodeOf(a)).toMatchObject({ position: before[0] });
            expect(nodeOf(b)).toMatchObject({ position: before[1] });
            expect(nodeOf(a)?.parentId).toBeUndefined();
            expect(groupPosition.x).toBeLessThan(before[0]!.x);
            expect(store.getState().selectedNodeIds.sort()).toEqual([a, b].sort());
        });

        it("grows the parent group with padding when a child moves", () => {
            const { store, add, nodeOf } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 100);
            store.getState().setSelection([a, b], []);
            const group = store.getState().groupSelection()!;
            const before = nodeOf(group)!;
            const childBefore = nodeOf(b)!;

            store.getState().onNodesChange(
                new NodeChangeset<DiagramNode>([
                    {
                        id: b,
                        type: "position",
                        position: { x: childBefore.position.x + 400, y: childBefore.position.y },
                        dragging: true,
                    },
                ]),
            );
            expect(nodeOf(group)?.width).toBe(before.width! + 400);
            expect(nodeOf(b)?.position.x).toBe(childBefore.position.x + 400);
        });

        it("keeps padding on every side while a child is dragged out to the top-left", () => {
            const { store, add, nodeOf } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 100);
            store.getState().setSelection([a, b], []);
            const group = store.getState().groupSelection()!;
            const before = nodeOf(group)!;
            const absoluteBefore = {
                x: before.position.x + nodeOf(b)!.position.x,
                y: before.position.y + nodeOf(b)!.position.y,
            };

            store
                .getState()
                .onNodesChange(
                    new NodeChangeset<DiagramNode>([
                        { id: b, type: "position", position: { x: -100, y: -60 }, dragging: true },
                    ]),
                );
            const grown = nodeOf(group)!;
            expect(nodeOf(b)?.position).toEqual({ x: 32, y: 48 });
            // the group origin followed the child; the child stays where the pointer put it
            expect(grown.position.x + 32).toBe(before.position.x - 100);
            expect(grown.position.y + 48).toBe(before.position.y - 60);
            expect(absoluteBefore.x).toBeGreaterThan(grown.position.x + 32);
        });

        it("aligns nodes across groups using canvas coordinates", () => {
            const { store, add, nodeOf } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 100);
            const c = add("C", 800, 600);
            store.getState().setSelection([a, b], []);
            store.getState().groupSelection();

            store.getState().setSelection([a, b, c], []);
            store.getState().alignSelectedComponents("vertical-center");

            const nodes = store.getState().document.nodes;
            const byId = new Map(nodes.map((node) => [node.id, node]));
            const centerY = (id: string) => {
                const node = byId.get(id)!;
                const parent = node.parentId ? byId.get(node.parentId) : undefined;
                return (parent?.position.y ?? 0) + node.position.y + node.height! / 2;
            };
            expect(centerY(a)).toBeCloseTo(centerY(c), 5);
            expect(centerY(b)).toBeCloseTo(centerY(c), 5);
            expect(nodeOf(a)?.parentId).toBeDefined();
            expect(nodeOf(c)?.parentId).toBeUndefined();
        });

        it("aligns a group with a loose node as one block", () => {
            const { store, add, nodeOf } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 300);
            const c = add("C", 800, 600);
            store.getState().setSelection([a, b], []);
            const group = store.getState().groupSelection()!;
            const before = store.getState().document.nodes.find((n) => n.id === group)!;

            store.getState().setSelection([group, c], []);
            store.getState().alignSelectedComponents("left");

            const after = store.getState().document.nodes.find((n) => n.id === group)!;
            expect(after.position.x).toBeCloseTo(before.position.x, 5);
            expect(after.position.y).toBeCloseTo(before.position.y, 5);
            expect(nodeOf(c)?.position.x).toBeCloseTo(before.position.x, 5);

            store.getState().alignSelectedComponents("top");
            expect(nodeOf(c)?.position.y).toBeCloseTo(before.position.y, 5);
        });

        it("keeps duplicated and pasted nodes inside the group they came from", () => {
            const { store, add, nodeOf } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 100);
            store.getState().setSelection([a, b], []);
            const group = store.getState().groupSelection()!;

            store.getState().setSelection([a], []);
            const [copy] = store.getState().duplicateSelection();
            expect(nodeOf(copy)?.parentId).toBe(group);

            store.getState().setSelection([b], []);
            const snapshot = store.getState().getSelectionSnapshot()!;
            const [pasted] = store.getState().pasteSelection(snapshot);
            expect(nodeOf(pasted)?.parentId).toBe(group);

            const [single] = [store.getState().duplicateComponentNode(a)!];
            expect(nodeOf(single)?.parentId).toBe(group);
        });

        it("keeps a hand-sized group from shrinking and fits it back on demand", () => {
            const { store, add } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 100);
            store.getState().setSelection([a, b], []);
            const group = store.getState().groupSelection()!;
            const snug = store.getState().document.nodes.find((n) => n.id === group)!;

            store.getState().beginGroupResize(group);
            store.getState().onNodesChange(
                new NodeChangeset<DiagramNode>([
                    {
                        type: "dimensions",
                        id: group,
                        dimensions: { width: snug.width! + 200, height: snug.height! },
                        setAttributes: true,
                    },
                ]),
            );
            expect(store.getState().document.nodes.find((n) => n.id === group)!.width).toBe(
                snug.width! + 200,
            );

            store.getState().onNodesChange(
                new NodeChangeset<DiagramNode>([
                    {
                        type: "dimensions",
                        id: group,
                        dimensions: { width: 50, height: 50 },
                        setAttributes: true,
                    },
                ]),
            );
            expect(store.getState().document.nodes.find((n) => n.id === group)!.width).toBe(
                snug.width,
            );

            store.getState().onNodesChange(
                new NodeChangeset<DiagramNode>([
                    {
                        type: "dimensions",
                        id: group,
                        dimensions: { width: snug.width! + 200, height: snug.height! },
                        setAttributes: true,
                    },
                ]),
            );
            store.getState().fitGroup(group);
            expect(store.getState().document.nodes.find((n) => n.id === group)!.width).toBe(
                snug.width,
            );
        });

        it("distributes nodes and groups with equal gaps", () => {
            const { store, add } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 300, 300);
            const c = add("C", 900, 200);
            const d = add("D", 1500, 500);
            store.getState().setSelection([b, c], []);
            const group = store.getState().groupSelection()!;

            store.getState().setSelection([a, group, d], []);
            store.getState().alignSelectedComponents("distribute-horizontal");

            const nodes = store.getState().document.nodes;
            const byId = new Map(nodes.map((node) => [node.id, node]));
            const rect = (id: string) => {
                const node = byId.get(id)!;
                const parent = node.parentId ? byId.get(node.parentId) : undefined;
                return {
                    x: (parent?.position.x ?? 0) + node.position.x,
                    width: node.width!,
                };
            };
            const first = rect(a);
            const middle = rect(group);
            const last = rect(d);
            expect(first.x).toBeCloseTo(100, 5);
            expect(middle.x - (first.x + first.width)).toBeCloseTo(
                last.x - (middle.x + middle.width),
                5,
            );
        });

        it("renames and recolors a group", () => {
            const { store, add, nodeOf } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 100);
            store.getState().setSelection([a, b], []);
            const group = store.getState().groupSelection()!;

            store.getState().renameGroup(group, "  Backend  ");
            store.getState().setGroupColor(group, "blue");
            expect(nodeOf(group)).toMatchObject({ data: { title: "Backend", color: "blue" } });
            store.getState().renameGroup(group, "   ");
            expect(nodeOf(group)).toMatchObject({ data: { title: "Backend" } });
        });

        it("only keeps a group in a marquee selection when the marquee encloses it", () => {
            const { store, add } = setup();
            const a = add("A", 100, 100);
            const b = add("B", 420, 100);
            const c = add("C", 800, 100);
            store.getState().setSelection([a, b], []);
            const group = store.getState().groupSelection()!;

            // marquee drawn inside the group around its children: the group itself is not selected
            store.getState().setSelection([group, a, b], []);
            store.getState().finishMarqueeSelection({ x: 80, y: 90, width: 700, height: 200 });
            expect(store.getState().selectedNodeIds.sort()).toEqual([a, b].sort());

            // marquee that encloses the whole group keeps it selected
            store.getState().setSelection([group, a, b, c], []);
            store.getState().finishMarqueeSelection({ x: 0, y: 0, width: 2000, height: 2000 });
            expect(store.getState().selectedNodeIds).toContain(group);
        });
    });

    it("copies, pastes, and duplicates a connected node selection", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const firstId = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "Client" }), { x: 80, y: 96 });
        const secondId = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "API" }), { x: 320, y: 96 });
        store.getState().connect({
            source: firstId,
            target: secondId,
            sourceHandle: "right-center",
            targetHandle: "left-center",
        });
        store.getState().setSelection([firstId, secondId], []);

        const snapshot = store.getState().getSelectionSnapshot();
        expect(snapshot?.nodes).toHaveLength(2);
        expect(snapshot?.edges).toHaveLength(1);

        const pastedIds = store.getState().pasteSelection(snapshot!, { x: 48, y: 64 });
        expect(pastedIds).toHaveLength(2);
        expect(store.getState().document.nodes).toHaveLength(4);
        expect(store.getState().document.edges).toHaveLength(2);
        expect(store.getState().selectedNodeIds).toEqual(pastedIds);
        expect(store.getState().document.nodes.at(-2)?.position).toEqual({ x: 128, y: 160 });
        expect(store.getState().document.edges.at(-1)).toMatchObject({
            source: pastedIds[0],
            target: pastedIds[1],
        });

        const duplicatedIds = store.getState().duplicateSelection();
        expect(duplicatedIds).toHaveLength(2);
        expect(store.getState().document.nodes).toHaveLength(6);
        expect(store.getState().document.edges).toHaveLength(3);
    });

    it("selects and deletes the complete graph as one undoable operation", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "Client" }), { x: 80, y: 96 });
        store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "API" }), { x: 320, y: 96 });

        store.getState().selectAll();
        expect(store.getState().selectedNodeIds).toHaveLength(2);
        expect(store.getState().document.nodes.every(({ selected }) => selected)).toBe(true);

        store.getState().deleteSelection();
        expect(store.getState().document.nodes).toHaveLength(0);
        store.getState().undo();
        expect(store.getState().document.nodes).toHaveLength(2);
    });

    it("updates and reverses a connection as undoable operations", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const source = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "Client" }), { x: 80, y: 96 });
        const target = store
            .getState()
            .addComponentNode(createComponentNodeData({ title: "API" }), { x: 320, y: 96 });
        store.getState().connect({
            source,
            target,
            sourceHandle: "right-center",
            targetHandle: "left-center",
        });

        const edge = store.getState().document.edges[0]!;
        store.getState().updateConnectionEdge(edge.id, {
            ...edge.data,
            label: "HTTPS",
            line: {
                ...edge.data.line,
                startMultiplicity: "1",
                endMultiplicity: "1..*",
                bendPoints: [
                    { x: 160, y: 80 },
                    { x: 240, y: 120 },
                ],
            },
            animation: { ...edge.data.animation, enabled: true, mode: "text", text: "JSON" },
        });
        expect(store.getState().document.edges[0]?.data).toMatchObject({
            label: "HTTPS",
            animation: { enabled: true, mode: "text", text: "JSON" },
        });

        store.getState().selectConnectionEdge(edge.id);
        expect(store.getState().selectedEdgeIds).toEqual([edge.id]);
        expect(store.getState().document.edges[0]?.selected).toBe(true);

        store.getState().reverseConnectionEdge(edge.id);
        expect(store.getState().document.edges[0]).toMatchObject({
            source: target,
            target: source,
            sourceHandle: "left-center",
            targetHandle: "right-center",
            data: {
                line: {
                    startMultiplicity: "1..*",
                    endMultiplicity: "1",
                    bendPoints: [
                        { x: 240, y: 120 },
                        { x: 160, y: 80 },
                    ],
                },
            },
        });
        store.getState().undo();
        expect(store.getState().document.edges[0]).toMatchObject({
            source,
            target,
            data: { line: { startMultiplicity: "1", endMultiplicity: "1..*" } },
        });
    });

    it("adds, edits, locks and removes shapes as undoable transactions", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const shapeId = store.getState().addShapeNode("ellipse", { x: 64, y: 96 });

        expect(store.getState().document.nodes[0]).toMatchObject({
            id: shapeId,
            type: "shape",
            data: { kind: "ellipse", text: "" },
        });
        expect(store.getState().selectedNodeIds).toEqual([shapeId]);

        store
            .getState()
            .updateShapeNode(shapeId, { text: "Retry", preset: "red", kind: "diamond" });
        expect(store.getState().document.nodes[0]).toMatchObject({
            data: { kind: "diamond", text: "Retry", preset: "red" },
        });

        store.getState().toggleComponentNodeLock(shapeId);
        expect(store.getState().document.nodes[0]).toMatchObject({
            draggable: false,
            data: { locked: true },
        });

        store.getState().undo();
        expect(store.getState().document.nodes[0]).toMatchObject({ data: { locked: false } });
        store.getState().deleteNode(shapeId);
        expect(store.getState().document.nodes).toHaveLength(0);
    });

    it("styles a shape's border and fill, but never turns a shape into text or back", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const shapeId = store.getState().addShapeNode("rectangle", { x: 0, y: 0 });
        const textId = store.getState().addShapeNode("text", { x: 0, y: 200 });
        const nodeData = (id: string) =>
            store.getState().document.nodes.find((node) => node.id === id)?.data;

        store.getState().updateShapeNode(shapeId, {
            borderStyle: "dashed",
            borderWidth: 3,
            borderColor: "#ff0000",
            backgroundColor: "#00ff00",
            backgroundTransparent: true,
            shadow: true,
        });
        expect(nodeData(shapeId)).toMatchObject({
            borderStyle: "dashed",
            borderWidth: 3,
            borderColor: "#ff0000",
            backgroundColor: "#00ff00",
            backgroundTransparent: true,
            shadow: true,
        });

        store.getState().updateShapeNode(shapeId, { kind: "text" });
        store.getState().updateShapeNode(textId, { kind: "ellipse" });
        expect(nodeData(shapeId)).toMatchObject({ kind: "rectangle" });
        expect(nodeData(textId)).toMatchObject({ kind: "text" });

        store.getState().updateShapeNode(shapeId, { kind: "hexagon" });
        expect(nodeData(shapeId)).toMatchObject({ kind: "hexagon" });
    });

    it("copies shapes together with their text and style", () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const shapeId = store.getState().addShapeNode("hexagon", { x: 0, y: 0 });
        store.getState().updateShapeNode(shapeId, { text: "Assumes one region", bold: true });

        const [copyId] = store.getState().duplicateSelection();

        expect(copyId).not.toBe(shapeId);
        expect(store.getState().document.nodes.find(({ id }) => id === copyId)).toMatchObject({
            type: "shape",
            width: 192,
            height: 112,
            data: { kind: "hexagon", text: "Assumes one region", bold: true },
        });
    });
});

describe("sequence block", () => {
    const setup = () => {
        const store = createDiagramStore(createDiagramDocument("test"));
        const id = store.getState().addSequenceNode({ x: 0, y: 0 });
        const data = () => {
            const node = store.getState().document.nodes.find((item) => item.id === id);
            if (node?.type !== "sequence") throw new Error("missing sequence");
            return node.data;
        };
        return { store, id, data };
    };

    it("changes in one undo step and skips a change that changes nothing", () => {
        const { store, id, data } = setup();
        const before = store.getState().past.length;
        store.getState().updateSequenceNode(id, (current) => ({ ...current }));
        expect(store.getState().past).toHaveLength(before);
        store.getState().updateSequenceNode(id, (current) => ({ ...current, title: "Login" }));
        expect(data().title).toBe("Login");
        store.getState().undo();
        expect(data().title).toBe("Sequence");
    });

    it("cannot be changed while locked", () => {
        const { store, id, data } = setup();
        store.getState().toggleComponentNodeLock(id);
        store.getState().updateSequenceNode(id, (current) => ({ ...current, title: "Login" }));
        expect(data().title).toBe("Sequence");
        expect(data().locked).toBe(true);
    });

    it("removes only the picked message with the delete key", () => {
        const { store, id, data } = setup();
        expect(store.getState().deleteSelectedPart()).toBe(false);
        const step = data().steps[0];
        store.getState().selectSequencePart({ nodeId: id, kind: "step", id: step.id });
        store.getState().setSelection([id], []);
        expect(store.getState().deleteSelectedPart()).toBe(true);
        expect(data().steps).toHaveLength(3);
        expect(store.getState().selectedSequencePart).toBeNull();
    });

    it("drops the picked part when something else is selected", () => {
        const { store, id, data } = setup();
        store.getState().selectSequencePart({ nodeId: id, kind: "step", id: data().steps[0].id });
        store.getState().setSelection([], []);
        expect(store.getState().selectedSequencePart).toBeNull();
    });

    it("duplicates with a new id and stays a valid clipboard", () => {
        const { store, id } = setup();
        const snapshot = store.getState().getSelectionSnapshot()!;
        expect(parseDiagramSelection(serializeDiagramSelection(snapshot))).not.toBeNull();
        const [copy] = store.getState().duplicateSelection();
        expect(copy).not.toBe(id);
        const node = store.getState().document.nodes.find((item) => item.id === copy);
        expect(node?.type).toBe("sequence");
    });
});
