// Finds tidy lines with square corners that go around boxes instead of through them
// The search runs on a sparse grid made from the edges of every box and the gaps between them
// and it also picks the side of each box a line leaves from and arrives at

export type RouterSide = "top" | "right" | "bottom" | "left";
export type RouterRect = { left: number; top: number; right: number; bottom: number };
export type RouterPoint = { x: number; y: number };

export type RouterRequest = {
    id: string;
    source: string;
    target: string;
    // Sides the line may use at each end and all four when left out
    fromSides?: readonly RouterSide[];
    toSides?: readonly RouterSide[];
};

export type RouterResult = {
    points: RouterPoint[];
    fromSide: RouterSide;
    toSide: RouterSide;
};

export type RouterAxis = "horizontal" | "vertical";

const SIDES: readonly RouterSide[] = ["top", "right", "bottom", "left"];
// Space kept between a line and any box it passes
const CLEARANCE = 20;
// Length of the short straight part where a line leaves or enters a box
const STUB = 24;
// A corner costs as much as this much extra length so lines prefer few corners
const BEND_COST = 140;
// Running along another line costs this much per unit so lines spread apart
const SHARE_COST = 2;
// Crossing another line costs this much
const CROSS_COST = 160;
// A side that faces away from the other end of the line
const AWAY_COST = 400;
// A side already used by lines going the other way so arrows do not meet head on
const MIXED_SIDE_COST = 700;
// A side already used by lines going the same way which reads as a clean fork
const SHARED_SIDE_COST = 30;
// A side across the main direction of the diagram when the other end lies ahead along that direction
// Fans then leave one side together and split like a bus instead of leaving from every side
const CROSS_AXIS_COST = 300;
// A line that runs along the border of a group, closer than this, looks like part of the border
const WALL_NEAR = 24;
// Extra price per unit of length for running along such a border
const WALL_COST = 3;
// Price per unit of length and per unit of distance for a run that sits off the middle of the gap
// between its two boxes so every line of a fork turns at the same place and the fork is even
const MIDDLE_PULL = 0.1;

const directions: Record<RouterSide, RouterPoint> = {
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
    top: { x: 0, y: -1 },
    bottom: { x: 0, y: 1 },
};

function inflate(rect: RouterRect, by: number): RouterRect {
    return {
        left: rect.left - by,
        top: rect.top - by,
        right: rect.right + by,
        bottom: rect.bottom + by,
    };
}

function unique(values: number[]) {
    return [...new Set(values.map((value) => Math.round(value)))].sort((a, b) => a - b);
}

export function sideAnchor(rect: RouterRect, side: RouterSide): RouterPoint {
    const x = Math.round((rect.left + rect.right) / 2);
    const y = Math.round((rect.top + rect.bottom) / 2);
    if (side === "left") return { x: rect.left, y };
    if (side === "right") return { x: rect.right, y };
    if (side === "top") return { x, y: rect.top };
    return { x, y: rect.bottom };
}

function stubOf(rect: RouterRect, side: RouterSide) {
    const anchor = sideAnchor(rect, side);
    return {
        x: anchor.x + directions[side].x * STUB,
        y: anchor.y + directions[side].y * STUB,
    };
}

// Small binary heap keyed by cost
class Queue {
    private costs: number[] = [];
    private values: number[] = [];
    get size() {
        return this.costs.length;
    }
    push(cost: number, value: number) {
        const { costs, values } = this;
        costs.push(cost);
        values.push(value);
        let index = costs.length - 1;
        while (index > 0) {
            const parent = (index - 1) >> 1;
            if (costs[parent] <= costs[index]) break;
            [costs[parent], costs[index]] = [costs[index], costs[parent]];
            [values[parent], values[index]] = [values[index], values[parent]];
            index = parent;
        }
    }
    pop(): [number, number] {
        const { costs, values } = this;
        const top: [number, number] = [costs[0], values[0]];
        const lastCost = costs.pop()!;
        const lastValue = values.pop()!;
        if (costs.length) {
            costs[0] = lastCost;
            values[0] = lastValue;
            let index = 0;
            for (;;) {
                const left = index * 2 + 1;
                const right = left + 1;
                let smallest = index;
                if (left < costs.length && costs[left] < costs[smallest]) smallest = left;
                if (right < costs.length && costs[right] < costs[smallest]) smallest = right;
                if (smallest === index) break;
                [costs[smallest], costs[index]] = [costs[index], costs[smallest]];
                [values[smallest], values[index]] = [values[index], values[smallest]];
                index = smallest;
            }
        }
        return top;
    }
}

function simplify(points: RouterPoint[]) {
    const out: RouterPoint[] = [];
    for (const point of points) {
        const last = out[out.length - 1];
        if (last && last.x === point.x && last.y === point.y) continue;
        while (out.length >= 2) {
            const a = out[out.length - 2];
            const b = out[out.length - 1];
            const straight = (a.x === b.x && b.x === point.x) || (a.y === b.y && b.y === point.y);
            if (!straight) break;
            out.pop();
        }
        out.push({ ...point });
    }
    return out;
}

// True when the side runs across the main direction and the other box lies fully ahead or behind along it
function acrossAxis(
    own: RouterRect,
    other: RouterRect,
    side: RouterSide,
    axis: RouterAxis | undefined,
) {
    if (axis === "horizontal") {
        const ahead = other.left > own.right || other.right < own.left;
        return ahead && (side === "top" || side === "bottom");
    }
    if (axis === "vertical") {
        const ahead = other.top > own.bottom || other.bottom < own.top;
        return ahead && (side === "left" || side === "right");
    }
    return false;
}

function facesAway(own: RouterRect, other: RouterRect, side: RouterSide) {
    if (side === "left") return other.right > own.left;
    if (side === "right") return other.left < own.right;
    if (side === "top") return other.bottom > own.top;
    return other.top < own.bottom;
}

// The middle of the gap a line turns in when its boxes are apart along an axis
// Lines that share an end use the gap between all of those boxes so a fork turns in one place
function gapMiddleOf(
    boxes: ReadonlyMap<string, RouterRect>,
    requests: readonly RouterRequest[],
    request: RouterRequest,
    horizontal: boolean,
) {
    const a = boxes.get(request.source);
    const b = boxes.get(request.target);
    if (!a || !b) return undefined;
    const [aLow, aHigh, bLow, bHigh] = horizontal
        ? [a.left, a.right, b.left, b.right]
        : [a.top, a.bottom, b.top, b.bottom];
    if (aHigh >= bLow && bHigh >= aLow) return undefined;
    const forward = aHigh < bLow;
    let near = forward ? aHigh : bHigh;
    let far = forward ? bLow : aLow;
    for (const other of requests) {
        const x = boxes.get(other.source);
        const y = boxes.get(other.target);
        if (!x || !y) continue;
        const [xLow, xHigh, yLow, yHigh] = horizontal
            ? [x.left, x.right, y.left, y.right]
            : [x.top, x.bottom, y.top, y.bottom];
        if (other.source === request.source && forward && yLow > aHigh) far = Math.min(far, yLow);
        if (other.target === request.target && forward && xHigh < bLow)
            near = Math.max(near, xHigh);
        if (other.source === request.source && !forward && yHigh < aLow)
            near = Math.max(near, yHigh);
        if (other.target === request.target && !forward && xLow > bHigh) far = Math.min(far, xLow);
    }
    return (near + far) / 2;
}

// Routes every request and returns the corner points of each line from start to end
// Boxes are avoided except the two boxes a line connects
export function routeOrthogonal(
    boxes: ReadonlyMap<string, RouterRect>,
    requests: readonly RouterRequest[],
    axis?: RouterAxis,
    // Borders of groups, which lines are kept off so a trunk does not hug a border
    walls: readonly RouterRect[] = [],
): Map<string, RouterResult> {
    const results = new Map<string, RouterResult>();
    const blocked = [...boxes].map(([id, rect]) => ({ id, rect: inflate(rect, CLEARANCE - 1) }));

    // The grid lines run along box edges with clearance through box middles and through gaps
    const xs: number[] = [];
    const ys: number[] = [];
    for (const rect of boxes.values()) {
        xs.push(rect.left - CLEARANCE, rect.right + CLEARANCE, (rect.left + rect.right) / 2);
        ys.push(rect.top - CLEARANCE, rect.bottom + CLEARANCE, (rect.top + rect.bottom) / 2);
        for (const side of SIDES) {
            const stub = stubOf(rect, side);
            xs.push(stub.x);
            ys.push(stub.y);
        }
    }
    // The middle of the gap between the two boxes of a line is a place to turn
    for (const request of requests) {
        const a = boxes.get(request.source);
        const b = boxes.get(request.target);
        if (!a || !b) continue;
        const across = gapMiddleOf(boxes, requests, request, true);
        const down = gapMiddleOf(boxes, requests, request, false);
        if (across !== undefined) xs.push(across);
        if (down !== undefined) ys.push(down);
    }
    const withGaps = (values: number[]) => {
        const sorted = unique(values);
        const out = [...sorted];
        for (let i = 1; i < sorted.length; i += 1) {
            if (sorted[i] - sorted[i - 1] > CLEARANCE * 3)
                out.push((sorted[i] + sorted[i - 1]) / 2);
        }
        return unique(out);
    };
    const gridX = withGaps(xs);
    const gridY = withGaps(ys);
    const indexX = new Map(gridX.map((value, index) => [value, index]));
    const indexY = new Map(gridY.map((value, index) => [value, index]));
    const width = gridX.length;
    const height = gridY.length;

    // Which grid points and steps are free of boxes ignoring the two ends of a line
    const pointBlockers: string[][] = Array.from({ length: width * height }, () => []);
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            for (const { id, rect } of blocked) {
                if (
                    gridX[x] > rect.left &&
                    gridX[x] < rect.right &&
                    gridY[y] > rect.top &&
                    gridY[y] < rect.bottom
                ) {
                    pointBlockers[y * width + x].push(id);
                }
            }
        }
    }
    const stepBlockers = (ax: number, ay: number, bx: number, by: number) => {
        const left = Math.min(gridX[ax], gridX[bx]);
        const right = Math.max(gridX[ax], gridX[bx]);
        const top = Math.min(gridY[ay], gridY[by]);
        const bottom = Math.max(gridY[ay], gridY[by]);
        const out: string[] = [];
        for (const { id, rect } of blocked) {
            if (left < rect.right && right > rect.left && top < rect.bottom && bottom > rect.top) {
                out.push(id);
            }
        }
        return out;
    };
    const stepCache = new Map<number, string[]>();
    const blockersOfStep = (cell: number, horizontal: boolean) => {
        const key = cell * 2 + (horizontal ? 0 : 1);
        let found = stepCache.get(key);
        if (!found) {
            const x = cell % width;
            const y = (cell - x) / width;
            found = horizontal ? stepBlockers(x, y, x + 1, y) : stepBlockers(x, y, x, y + 1);
            stepCache.set(key, found);
        }
        return found;
    };

    // How many earlier lines use each grid step so later lines keep away from them
    const horizontalUse = new Map<number, number>();
    const verticalUse = new Map<number, number>();
    // The same counts kept per line end so lines from one source or into one target can share a trunk
    const endUse = new Map<string, number>();
    const endKey = (end: string, horizontal: boolean, low: number) =>
        `${end}|${horizontal ? "h" : "v"}|${low}`;
    // Lines already attached to each side of each box and which way they go
    const sideUse = new Map<string, { out: number; in: number }>();
    const usageOf = (box: string, side: RouterSide) =>
        sideUse.get(`${box}|${side}`) ?? { out: 0, in: 0 };

    // Long lines first so short lines fit around them
    const centre = (rect: RouterRect) => ({
        x: (rect.left + rect.right) / 2,
        y: (rect.top + rect.bottom) / 2,
    });
    const spanOf = (request: RouterRequest) => {
        const a = boxes.get(request.source);
        const b = boxes.get(request.target);
        if (!a || !b) return 0;
        return Math.abs(centre(a).x - centre(b).x) + Math.abs(centre(a).y - centre(b).y);
    };
    // Lines between boxes that line up go first so they keep their straight path
    const alignedOf = (request: RouterRequest) => {
        const a = boxes.get(request.source);
        const b = boxes.get(request.target);
        if (!a || !b) return false;
        const [ca, cb] = [centre(a), centre(b)];
        return Math.abs(ca.x - cb.x) < 1 || Math.abs(ca.y - cb.y) < 1;
    };
    const order = [...requests].sort(
        (a, b) => Number(alignedOf(b)) - Number(alignedOf(a)) || spanOf(b) - spanOf(a),
    );

    for (const request of order) {
        const fromRect = boxes.get(request.source);
        const toRect = boxes.get(request.target);
        if (!fromRect || !toRect || request.source === request.target) continue;
        const skip = new Set([request.source, request.target]);
        const free = (ids: string[]) => ids.every((id) => skip.has(id));
        // The two end boxes let a line come close but never pass through them
        const throughEnd = (ax: number, ay: number, bx: number, by: number) => {
            const left = Math.min(gridX[ax], gridX[bx]);
            const right = Math.max(gridX[ax], gridX[bx]);
            const top = Math.min(gridY[ay], gridY[by]);
            const bottom = Math.max(gridY[ay], gridY[by]);
            return [fromRect, toRect].some(
                (rect) =>
                    left < rect.right &&
                    right > rect.left &&
                    top < rect.bottom &&
                    bottom > rect.top,
            );
        };

        // The middle of the gap between the two boxes when they are apart on an axis
        const middleX = gapMiddleOf(boxes, requests, request, true);
        const middleY = gapMiddleOf(boxes, requests, request, false);
        const offMiddle = (ax: number, ay: number, bx: number) => {
            if (ax === bx) {
                return middleX === undefined ? 0 : Math.abs(gridX[ax] - middleX);
            }
            return middleY === undefined ? 0 : Math.abs(gridY[ay] - middleY);
        };

        // Length of a step that runs along a group border
        const alongWall = (ax: number, ay: number, bx: number, by: number) => {
            const horizontal = ay === by;
            const from = horizontal
                ? Math.min(gridX[ax], gridX[bx])
                : Math.min(gridY[ay], gridY[by]);
            const to = horizontal ? Math.max(gridX[ax], gridX[bx]) : Math.max(gridY[ay], gridY[by]);
            let near = 0;
            for (const wall of walls) {
                const edges = horizontal ? [wall.top, wall.bottom] : [wall.left, wall.right];
                const [low, high] = horizontal ? [wall.left, wall.right] : [wall.top, wall.bottom];
                const at = horizontal ? gridY[ay] : gridX[ax];
                if (!edges.some((edge) => Math.abs(edge - at) <= WALL_NEAR)) continue;
                near += Math.max(0, Math.min(to, high) - Math.max(from, low));
            }
            return near;
        };

        const best = new Float64Array(width * height * 2).fill(Infinity);
        const previous = new Int32Array(width * height * 2).fill(-1);
        const startSide = new Int8Array(width * height * 2).fill(-1);
        const queue = new Queue();
        const stateOf = (x: number, y: number, dir: number) => (y * width + x) * 2 + dir;

        // Every allowed side of the source is a place to start with its own price
        for (const side of request.fromSides ?? SIDES) {
            const stub = stubOf(fromRect, side);
            const x = indexX.get(Math.round(stub.x));
            const y = indexY.get(Math.round(stub.y));
            if (x === undefined || y === undefined) continue;
            if (!free(pointBlockers[y * width + x])) continue;
            const use = usageOf(request.source, side);
            const price =
                (facesAway(fromRect, toRect, side) ? AWAY_COST : 0) +
                (acrossAxis(fromRect, toRect, side, axis) ? CROSS_AXIS_COST : 0) +
                use.in * MIXED_SIDE_COST +
                use.out * SHARED_SIDE_COST;
            const dir = side === "left" || side === "right" ? 0 : 1;
            const state = stateOf(x, y, dir);
            if (price < best[state]) {
                best[state] = price;
                startSide[state] = SIDES.indexOf(side);
                queue.push(price, state);
            }
        }
        // Every allowed side of the target is a place to finish with its own price
        const goals = new Map<number, { side: RouterSide; price: number; dir: number }[]>();
        for (const side of request.toSides ?? SIDES) {
            const stub = stubOf(toRect, side);
            const x = indexX.get(Math.round(stub.x));
            const y = indexY.get(Math.round(stub.y));
            if (x === undefined || y === undefined) continue;
            const use = usageOf(request.target, side);
            const price =
                (facesAway(toRect, fromRect, side) ? AWAY_COST : 0) +
                (acrossAxis(toRect, fromRect, side, axis) ? CROSS_AXIS_COST : 0) +
                use.out * MIXED_SIDE_COST +
                use.in * SHARED_SIDE_COST;
            const cell = y * width + x;
            const dir = side === "left" || side === "right" ? 0 : 1;
            goals.set(cell, [...(goals.get(cell) ?? []), { side, price, dir }]);
        }

        let finish: { state: number; side: RouterSide; cost: number } | null = null;
        while (queue.size) {
            const [cost, state] = queue.pop();
            if (cost > best[state]) continue;
            if (finish && cost >= finish.cost) break;
            const dir = state % 2;
            const cell = (state - dir) / 2;
            const x = cell % width;
            const y = (cell - x) / width;
            for (const goal of goals.get(cell) ?? []) {
                // Arriving across the side normal needs one more corner at the box
                const total = cost + goal.price + (goal.dir === dir ? 0 : BEND_COST);
                if (!finish || total < finish.cost)
                    finish = { state, side: goal.side, cost: total };
            }
            const moves: [number, number, number][] = [
                [x - 1, y, 0],
                [x + 1, y, 0],
                [x, y - 1, 1],
                [x, y + 1, 1],
            ];
            for (const [nx, ny, nextDir] of moves) {
                if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
                if (!free(pointBlockers[ny * width + nx])) continue;
                const low = Math.min(ny, y) * width + Math.min(nx, x);
                if (!free(blockersOfStep(low, nextDir === 0))) continue;
                if (throughEnd(x, y, nx, ny)) continue;
                const length = Math.abs(gridX[nx] - gridX[x]) + Math.abs(gridY[ny] - gridY[y]);
                const allUse =
                    nextDir === 0 ? (horizontalUse.get(low) ?? 0) : (verticalUse.get(low) ?? 0);
                const sameEnds =
                    (endUse.get(endKey(`>${request.source}`, nextDir === 0, low)) ?? 0) +
                    (endUse.get(endKey(`<${request.target}`, nextDir === 0, low)) ?? 0);
                const used = Math.max(0, allUse - sameEnds);
                // Lines that share an end with this one meet it at a fork and do not cross it
                const crossEnds =
                    (endUse.get(endKey(`>${request.source}`, nextDir !== 0, low)) ?? 0) +
                    (endUse.get(endKey(`<${request.target}`, nextDir !== 0, low)) ?? 0);
                const across = Math.max(
                    0,
                    (nextDir === 0 ? (verticalUse.get(low) ?? 0) : (horizontalUse.get(low) ?? 0)) -
                        crossEnds,
                );
                const total =
                    cost +
                    length +
                    (nextDir !== dir ? BEND_COST : 0) +
                    used * length * SHARE_COST +
                    (walls.length ? alongWall(x, y, nx, ny) * WALL_COST : 0) +
                    length * offMiddle(x, y, nx) * MIDDLE_PULL +
                    (across > 0 ? CROSS_COST : 0);
                const next = stateOf(nx, ny, nextDir);
                if (total < best[next]) {
                    best[next] = total;
                    previous[next] = state;
                    startSide[next] = startSide[state];
                    queue.push(total, next);
                }
            }
        }
        if (!finish) continue;

        const path: RouterPoint[] = [];
        const cells: [number, number][] = [];
        for (let state = finish.state; state !== -1; state = previous[state]) {
            const dir = state % 2;
            const cell = (state - dir) / 2;
            const x = cell % width;
            const y = (cell - x) / width;
            path.unshift({ x: gridX[x], y: gridY[y] });
            cells.unshift([x, y]);
        }
        for (let i = 1; i < cells.length; i += 1) {
            const [ax, ay] = cells[i - 1];
            const [bx, by] = cells[i];
            const low = Math.min(ay, by) * width + Math.min(ax, bx);
            const map = ay === by ? horizontalUse : verticalUse;
            map.set(low, (map.get(low) ?? 0) + 1);
            for (const end of [`>${request.source}`, `<${request.target}`]) {
                const key = endKey(end, ay === by, low);
                endUse.set(key, (endUse.get(key) ?? 0) + 1);
            }
        }
        const fromSide = SIDES[startSide[finish.state]];
        const toSide = finish.side;
        const fromUse = usageOf(request.source, fromSide);
        sideUse.set(`${request.source}|${fromSide}`, { ...fromUse, out: fromUse.out + 1 });
        const toUse = usageOf(request.target, toSide);
        sideUse.set(`${request.target}|${toSide}`, { ...toUse, in: toUse.in + 1 });
        results.set(request.id, {
            points: simplify([sideAnchor(fromRect, fromSide), ...path, sideAnchor(toRect, toSide)]),
            fromSide,
            toSide,
        });
    }
    return results;
}
