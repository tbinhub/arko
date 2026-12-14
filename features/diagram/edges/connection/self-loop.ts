import type { Position, Rect } from "@xyflow/react";

// Run along the outside of the node, including when a pair of rows collapses to one handle.
export function selfLoop(
    bounds: Rect,
    a: Position,
    b: Position,
    x: number,
    y: number,
    u: number,
    v: number,
): [string, number, number] {
    const sides = ["top", "right", "bottom", "left"];
    const i = sides.indexOf(a),
        j = sides.indexOf(b);
    const l = bounds.x - 56,
        r = bounds.x + bounds.width + 56,
        t = bounds.y - 56,
        d = bounds.y + bounds.height + 56;
    const corners = [
        [l, t],
        [r, t],
        [r, d],
        [l, d],
    ];
    const project = (side: number, x: number, y: number) =>
        [
            [x, t],
            [r, y],
            [x, d],
            [l, y],
        ][side];
    const start = project(i, x, y),
        end = project(j, u, v);
    const turns: number[][] = [];
    const delta = (j - i + 4) % 4;
    if (delta === 1 || delta === 2) turns.push(corners[(i + 1) % 4]);
    if (delta === 2 || delta === 3) turns.push(corners[j === (i + 3) % 4 ? i : j]);
    if (!delta && Math.hypot(x - u, y - v) < 2) {
        const dx = i % 2 ? 0 : 36,
            dy = i % 2 ? 36 : 0;
        turns.push(
            [start[0] + dx, start[1] + dy],
            [(x + start[0]) / 2 + dx, (y + start[1]) / 2 + dy],
        );
        end[0] = (x + start[0]) / 2;
        end[1] = (y + start[1]) / 2;
    }
    const points = [start, ...turns, end];
    const mid = Math.floor(points.length / 2);
    const p = points[mid],
        q = points[points.length - 1 - mid];
    return [
        "M" + [[x, y], ...points, [u, v]].map((p) => p.join(",")).join(" L"),
        (p[0] + q[0]) / 2,
        (p[1] + q[1]) / 2,
    ];
}
