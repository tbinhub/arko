import { describe, expect, it } from "vitest";
import { createDiagramDocument } from "@/features/diagram/model/templates";
import { createComponentNodeData } from "@/features/diagram/nodes/component/component-node.factory";
import { createDiagramStore } from "@/features/diagram/store/diagram-store";

describe("diagram store", () => {
    it("updates diagram metadata and viewport", () => {
        const store = createDiagramStore(createDiagramDocument("test"));

        store.getState().setTitle("System overview");
        store.getState().setViewport({ x: 32, y: 48, zoom: 0.8 });

        expect(store.getState().document.title).toBe("System overview");
        expect(store.getState().document.viewport).toEqual({ x: 32, y: 48, zoom: 0.8 });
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
            store.getState().document.nodes.map(({ data }) => ({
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
                    bendPoints: [
                        { x: 240, y: 120 },
                        { x: 160, y: 80 },
                    ],
                },
            },
        });
        store.getState().undo();
        expect(store.getState().document.edges[0]).toMatchObject({ source, target });
    });
});
