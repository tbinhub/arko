import { Position } from "@xyflow/react";
import { describe, expect, it } from "vitest";
import { getSmoothStepRoute, moveSmoothStepSegment } from "./smooth-step-route";

const endpoints = {
    sourceX: 0,
    sourceY: 40,
    sourcePosition: Position.Right,
    targetX: 240,
    targetY: 160,
    targetPosition: Position.Left,
};

describe("smooth step route", () => {
    it("creates draggable handles for the orthogonal segments", () => {
        const route = getSmoothStepRoute(endpoints, []);

        expect(route.path).toContain(" Q");
        expect(route.segments).toHaveLength(3);
        expect(route.segments.map(({ orientation }) => orientation)).toEqual([
            "horizontal",
            "vertical",
            "horizontal",
        ]);
    });

    it("moves an internal segment only on its perpendicular axis", () => {
        const route = getSmoothStepRoute(endpoints, []);
        const moved = moveSmoothStepSegment(route.points, 1, { x: 180, y: 900 }, endpoints);

        expect(moved[1].x).toBe(180);
        expect(moved[2].x).toBe(180);
        expect(moved[1].y).toBe(route.points[1].y);
        expect(moved[2].y).toBe(route.points[2].y);
    });

    it("adds an orthogonal dogleg when moving a terminal segment", () => {
        const route = getSmoothStepRoute({ ...endpoints, targetY: endpoints.sourceY }, []);
        const moved = moveSmoothStepSegment(
            route.points,
            0,
            { x: 120, y: 120 },
            {
                ...endpoints,
                targetY: endpoints.sourceY,
            },
        );

        expect(moved).toEqual([
            { x: 0, y: 40 },
            { x: 24, y: 40 },
            { x: 24, y: 120 },
            { x: 216, y: 120 },
            { x: 216, y: 40 },
            { x: 240, y: 40 },
        ]);
    });

    it("restores a saved route while keeping endpoints orthogonal", () => {
        const route = getSmoothStepRoute(endpoints, [
            { x: 40, y: 999 },
            { x: 40, y: 100 },
            { x: 200, y: 100 },
            { x: 200, y: -999 },
        ]);

        expect(route.points[1]).toEqual({ x: 40, y: 40 });
        expect(route.points.at(-2)).toEqual({ x: 200, y: 160 });
    });
});
