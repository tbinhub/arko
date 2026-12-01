import { describe, expect, it } from "vitest";
import { createDiagramDocument } from "@/features/diagram/model/templates";
import { createDiagramStore } from "@/features/diagram/store/diagram-store";

describe("diagram store", () => {
    it("updates diagram metadata and viewport", () => {
        const store = createDiagramStore(createDiagramDocument("test"));

        store.getState().setTitle("System overview");
        store.getState().setViewport({ x: 32, y: 48, zoom: 0.8 });

        expect(store.getState().document.title).toBe("System overview");
        expect(store.getState().document.viewport).toEqual({ x: 32, y: 48, zoom: 0.8 });
    });
});
