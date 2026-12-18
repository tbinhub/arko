import type { XYPosition } from "@xyflow/react";

export type LabelSize = { width: number; height: number };

const SAMPLES_PER_CURVE = 24;
const VERTICAL_THRESHOLD = 89;

/** Turns the absolute M/L/C/Q path strings used by connections into a polyline. */
export function samplePath(path: string): XYPosition[] {
    const tokens = path.match(/[MLCQ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? [];
    const points: XYPosition[] = [];
    let command = "";
    let index = 0;
    const readPoint = (): XYPosition => {
        const point = { x: Number(tokens[index]), y: Number(tokens[index + 1]) };
        index += 2;
        return point;
    };

    while (index < tokens.length) {
        if (/^[MLCQ]$/i.test(tokens[index])) {
            command = tokens[index].toUpperCase();
            index += 1;
            continue;
        }
        const start = points.at(-1);
        if (command === "M" || command === "L") {
            points.push(readPoint());
        } else if (command === "Q" && start) {
            const control = readPoint();
            const end = readPoint();
            for (let step = 1; step <= SAMPLES_PER_CURVE; step += 1) {
                const t = step / SAMPLES_PER_CURVE;
                const u = 1 - t;
                points.push({
                    x: u * u * start.x + 2 * u * t * control.x + t * t * end.x,
                    y: u * u * start.y + 2 * u * t * control.y + t * t * end.y,
                });
            }
        } else if (command === "C" && start) {
            const first = readPoint();
            const second = readPoint();
            const end = readPoint();
            for (let step = 1; step <= SAMPLES_PER_CURVE; step += 1) {
                const t = step / SAMPLES_PER_CURVE;
                const u = 1 - t;
                points.push({
                    x:
                        u * u * u * start.x +
                        3 * u * u * t * first.x +
                        3 * u * t * t * second.x +
                        t * t * t * end.x,
                    y:
                        u * u * u * start.y +
                        3 * u * u * t * first.y +
                        3 * u * t * t * second.y +
                        t * t * t * end.y,
                });
            }
        } else {
            index += 1;
        }
    }

    return points;
}

export type LabelPlacement = { center: XYPosition; angle: number };

function pointAtLength(points: readonly XYPosition[], lengths: readonly number[], at: number) {
    let traversed = 0;
    for (let i = 0; i < lengths.length; i += 1) {
        if (traversed + lengths[i] >= at && lengths[i] > 0) {
            const ratio = (at - traversed) / lengths[i];
            const start = points[i];
            const end = points[i + 1];
            return {
                x: start.x + (end.x - start.x) * ratio,
                y: start.y + (end.y - start.y) * ratio,
            };
        }
        traversed += lengths[i];
    }
    return points.at(-1) ?? { x: 0, y: 0 };
}

/**
 * Label that sits on the middle of the path and runs along it. The angle comes from the chord
 * the label itself spans, so a curve is followed smoothly and a tiny jog in a stepped route does
 * not tip the text over. The text never reads upside down, and vertical text reads from bottom to top.
 */
export function placeLabelAlongPath(
    points: readonly XYPosition[],
    labelWidth: number,
): LabelPlacement {
    if (points.length < 2) return { center: points[0] ?? { x: 0, y: 0 }, angle: 0 };

    const lengths = points
        .slice(1)
        .map((point, i) => Math.hypot(point.x - points[i].x, point.y - points[i].y));
    const total = lengths.reduce((sum, length) => sum + length, 0);
    const middle = total / 2;
    const half = Math.min(labelWidth / 2, middle);
    const center = pointAtLength(points, lengths, middle);
    const before = pointAtLength(points, lengths, middle - half);
    const after = pointAtLength(points, lengths, middle + half);

    let angle = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI;
    // Vertical text reads from bottom to top; everything else reads left to right.
    if (angle > VERTICAL_THRESHOLD) angle -= 180;
    else if (angle < -90) angle += 180;

    return { center, angle };
}

/**
 * Label for a stepped route, which only has horizontal and vertical runs. Like AvyDraw, a route
 * with a vertical run always carries its label there: upright, reading bottom to top, centred on
 * that run and free to run longer than it. With several vertical runs, one inside the route beats
 * one that touches a node, then the one nearest the middle of the route wins. A route with no
 * vertical run lays the label flat on its middle instead.
 */
export function placeLabelOnRoute(route: readonly XYPosition[]): LabelPlacement {
    if (route.length < 2) return { center: route[0] ?? { x: 0, y: 0 }, angle: 0 };

    const lengths = route
        .slice(1)
        .map((point, i) => Math.hypot(point.x - route[i].x, point.y - route[i].y));
    const middle = lengths.reduce((sum, length) => sum + length, 0) / 2;

    // Lines from one node share their first run as a trunk, so a vertical run inside the route
    // wins over one that touches a node and labels of sibling lines stay apart
    let nearest = -1;
    let nearestInner = false;
    let nearestDistance = Infinity;
    let traversed = 0;
    for (let i = 0; i < lengths.length; i += 1) {
        const vertical =
            lengths[i] > 0 &&
            Math.abs(route[i + 1].x - route[i].x) < Math.abs(route[i + 1].y - route[i].y);
        const inner = i > 0 && i < lengths.length - 1;
        const distance = Math.abs(traversed + lengths[i] / 2 - middle);
        const better = inner !== nearestInner ? inner : distance < nearestDistance;
        if (vertical && (nearest < 0 || better)) {
            nearest = i;
            nearestInner = inner;
            nearestDistance = distance;
        }
        traversed += lengths[i];
    }

    if (nearest >= 0) {
        const start = route[nearest];
        const end = route[nearest + 1];
        return { center: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }, angle: -90 };
    }

    // Only horizontal runs: flat, on the middle of the route.
    let run = 0;
    traversed = 0;
    for (let i = 0; i < lengths.length; i += 1) {
        run = i;
        if (traversed + lengths[i] >= middle) break;
        traversed += lengths[i];
    }
    const ratio = lengths[run] === 0 ? 0 : (middle - traversed) / lengths[run];
    return {
        center: {
            x: route[run].x + (route[run + 1].x - route[run].x) * ratio,
            y: route[run].y + (route[run + 1].y - route[run].y) * ratio,
        },
        angle: 0,
    };
}

let measureContext: CanvasRenderingContext2D | null | undefined;

/** Width and height of one line of label text, measured with the page font. */
export function measureLabel(text: string, fontSize: number, fontWeight: number): LabelSize {
    const height = Math.ceil(fontSize * 1.3);
    if (typeof document === "undefined") {
        return { width: Math.ceil(text.length * fontSize * 0.7), height };
    }
    if (measureContext === undefined) {
        measureContext = document.createElement("canvas").getContext("2d");
    }
    if (!measureContext) return { width: Math.ceil(text.length * fontSize * 0.7), height };

    const family = getComputedStyle(document.body).fontFamily || "sans-serif";
    measureContext.font = `${fontWeight} ${fontSize}px ${family}`;
    return { width: Math.ceil(measureContext.measureText(text).width), height };
}

export const LABEL_FONT_SIZE = 12;
export const LABEL_FONT_WEIGHT = 600;

const MULTIPLICITY_SPACE = 28;
const LINE_SPACE = 24;

/**
 * How much of a line's length its text needs: the label, a multiplicity at each end and a bit of
 * visible line around them. Layouts use it so nodes are never packed closer than their text.
 */
export function getConnectionTextSpace(data: {
    label: string;
    line: { startMultiplicity?: string; endMultiplicity?: string };
}) {
    const label = data.label
        ? measureLabel(data.label, LABEL_FONT_SIZE, LABEL_FONT_WEIGHT).width
        : 0;
    const multiplicities =
        (data.line.startMultiplicity ? MULTIPLICITY_SPACE : 0) +
        (data.line.endMultiplicity ? MULTIPLICITY_SPACE : 0);
    const text = label + multiplicities;
    return text > 0 ? text + LINE_SPACE : 0;
}
