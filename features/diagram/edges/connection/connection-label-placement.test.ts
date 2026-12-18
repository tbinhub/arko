import { describe, expect, it } from "vitest";

import { placeLabelAlongPath, placeLabelOnRoute, samplePath } from "./connection-label-placement";

const width = 90;

describe("connection label placement", () => {
    it("sits on the middle of a straight line and runs along it", () => {
        const rising = placeLabelAlongPath(samplePath("M0,300 L300,0"), width);
        expect(rising.center.x).toBeCloseTo(150, 5);
        expect(rising.center.y).toBeCloseTo(150, 5);
        expect(rising.angle).toBeCloseTo(-45, 5);

        const falling = placeLabelAlongPath(samplePath("M0,0 L300,200"), width);
        expect(falling.angle).toBeCloseTo((Math.atan2(200, 300) * 180) / Math.PI, 5);
    });

    it("never turns the text upside down", () => {
        for (const path of ["M300,0 L0,120", "M300,300 L0,0", "M0,300 L0,0", "M0,0 L0,300"]) {
            const { angle } = placeLabelAlongPath(samplePath(path), width);
            expect(angle).toBeGreaterThanOrEqual(-90);
            expect(angle).toBeLessThanOrEqual(89);
        }
        expect(placeLabelAlongPath(samplePath("M300,0 L0,120"), width).angle).toBeCloseTo(
            -(Math.atan2(120, 300) * 180) / Math.PI,
            5,
        );
    });

    it("follows a curve by the chord under the label", () => {
        const { center, angle } = placeLabelAlongPath(
            samplePath("M0,0 C150,0 150,200 300,200"),
            width,
        );
        expect(center.x).toBeCloseTo(150, 0);
        expect(center.y).toBeCloseTo(100, 0);
        expect(angle).toBeGreaterThan(30);
        expect(angle).toBeLessThan(80);
    });

    it("ignores a short jog in a stepped route", () => {
        const { center, angle } = placeLabelAlongPath(
            [
                { x: 281, y: 233 },
                { x: 555, y: 233 },
                { x: 555, y: 240 },
                { x: 845, y: 240 },
            ],
            width,
        );
        expect(center.x).toBeCloseTo(559.5, 0);
        expect(Math.abs(angle)).toBeLessThan(10);
    });

    it("reads a vertical segment from bottom to top, whichever way it points", () => {
        const down = placeLabelAlongPath(
            [
                { x: 0, y: 0 },
                { x: 0, y: 400 },
            ],
            width,
        );
        const up = placeLabelAlongPath(
            [
                { x: 0, y: 400 },
                { x: 0, y: 0 },
            ],
            width,
        );
        expect(down.angle).toBeCloseTo(-90, 5);
        expect(up.angle).toBeCloseTo(-90, 5);
    });

    it("samples curves into many points", () => {
        expect(samplePath("M0,0 C150,0 150,200 300,200").length).toBeGreaterThan(20);
    });

    describe("on a stepped route", () => {
        it("stands upright on the vertical run, centred on it", () => {
            const { center, angle } = placeLabelOnRoute([
                { x: 0, y: 400 },
                { x: 100, y: 400 },
                { x: 100, y: 0 },
                { x: 220, y: 0 },
            ]);
            expect(center).toEqual({ x: 100, y: 200 });
            expect(angle).toBe(-90);
        });

        it("stays on a vertical run even when it is shorter than the label", () => {
            // A 70px vertical run with a long label: the label overflows it, on purpose.
            const { center, angle } = placeLabelOnRoute([
                { x: 0, y: 0 },
                { x: 250, y: 0 },
                { x: 250, y: 70 },
                { x: 400, y: 70 },
            ]);
            expect(center).toEqual({ x: 250, y: 35 });
            expect(angle).toBe(-90);
        });

        it("stays on the vertical run next to a tiny jog's longer horizontal runs", () => {
            const { center, angle } = placeLabelOnRoute([
                { x: 281, y: 233 },
                { x: 555, y: 233 },
                { x: 555, y: 240 },
                { x: 845, y: 240 },
            ]);
            expect(center).toEqual({ x: 555, y: 236.5 });
            expect(angle).toBe(-90);
        });

        it("picks the vertical run nearest the middle when there are several", () => {
            const { center } = placeLabelOnRoute([
                { x: 0, y: 0 },
                { x: 40, y: 0 },
                { x: 40, y: 100 },
                { x: 200, y: 100 },
                { x: 200, y: 200 },
                { x: 400, y: 200 },
            ]);
            // The route's middle is 300 along; the run at x 200 is centred at 350, the one at
            // x 40 at 90, so the later one is nearer.
            expect(center).toEqual({ x: 200, y: 150 });
        });

        it("prefers a vertical run inside the route over the trunk at a node", () => {
            const { center } = placeLabelOnRoute([
                { x: 0, y: 400 },
                { x: 0, y: 200 },
                { x: -100, y: 200 },
                { x: -100, y: 140 },
                { x: -160, y: 140 },
            ]);
            expect(center).toEqual({ x: -100, y: 170 });
        });

        it("lies flat on the middle when the route has no vertical run", () => {
            const { center, angle } = placeLabelOnRoute([
                { x: 0, y: 50 },
                { x: 400, y: 50 },
            ]);
            expect(center).toEqual({ x: 200, y: 50 });
            expect(angle).toBe(0);
        });
    });
});
