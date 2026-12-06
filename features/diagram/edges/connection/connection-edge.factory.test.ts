import { describe, expect, it } from "vitest";
import {
    createConnectionEdge,
    normalizeConnectionEdge,
    normalizeConnectionEdgeData,
} from "./connection-edge.factory";

describe("connection edge factory", () => {
    it("creates a typed connection with production defaults", () => {
        const edge = createConnectionEdge({
            source: "client",
            target: "api",
            sourceHandle: "right-center",
            targetHandle: "left-center",
        });

        expect(edge).toMatchObject({
            type: "connection",
            source: "client",
            target: "api",
            data: {
                label: "",
                metadata: "",
                preset: "default",
                line: {
                    shape: "bezier",
                    width: 2,
                    style: "solid",
                    startMarker: "none",
                    endMarker: "arrow-closed",
                    bendPoints: [],
                },
                animation: {
                    enabled: false,
                    mode: "icon",
                    speed: "normal",
                },
            },
        });
    });

    it("fills missing fields when loading legacy connections", () => {
        const edge = normalizeConnectionEdge({
            id: "legacy-edge",
            source: "client",
            target: "api",
        });

        expect(edge?.type).toBe("connection");
        expect(edge?.data.line.endMarker).toBe("arrow-closed");
        expect(edge?.data.animation.backgroundColor).toBeNull();
        expect(edge?.data.line.bendPoints).toEqual([]);
    });

    it("normalizes partial custom data without losing valid values", () => {
        expect(
            normalizeConnectionEdgeData({
                label: "HTTPS",
                line: {
                    shape: "straight",
                    style: "dashed",
                    bendPoints: [{ x: 120, y: 80 }],
                },
                animation: { enabled: true, mode: "text", text: "JSON" },
            }),
        ).toMatchObject({
            label: "HTTPS",
            line: {
                shape: "straight",
                style: "dashed",
                width: 2,
                bendPoints: [{ x: 120, y: 80 }],
            },
            animation: { enabled: true, mode: "text", text: "JSON", speed: "normal" },
        });
    });
});
