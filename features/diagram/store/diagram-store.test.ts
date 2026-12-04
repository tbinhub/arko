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
});
