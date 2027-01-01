export type Box = { x: number; y: number; width: number; height: number };
export type Side = "top" | "right" | "bottom" | "left";

const GAP = 16;
const EDGE = 12;

export function unionBox(boxes: readonly Box[]): Box | null {
    if (boxes.length === 0) return null;
    const x = Math.min(...boxes.map((box) => box.x));
    const y = Math.min(...boxes.map((box) => box.y));
    return {
        x,
        y,
        width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
        height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
    };
}

export function padBox(box: Box, padding: number): Box {
    return {
        x: box.x - padding,
        y: box.y - padding,
        width: box.width + padding * 2,
        height: box.height + padding * 2,
    };
}

function clamp(value: number, size: number, limit: number) {
    return Math.max(EDGE, Math.min(value, limit - size - EDGE));
}

/** Puts the card on the first side with enough room and keeps it on the screen. */
export function placeCard(
    target: Box | null,
    card: { width: number; height: number },
    screen: { width: number; height: number },
    sides: readonly Side[],
): { x: number; y: number } {
    const middle = {
        x: clamp((screen.width - card.width) / 2, card.width, screen.width),
        y: clamp(screen.height - card.height - 32, card.height, screen.height),
    };
    if (!target) return middle;

    const centerX = clamp(target.x + (target.width - card.width) / 2, card.width, screen.width);
    // Beside a tall panel the card sits low so the diagram stays in sight
    const isTall = target.height > screen.height * 0.6;
    const besideY = isTall
        ? target.y + target.height - card.height
        : target.y + (target.height - card.height) / 2;
    const centerY = clamp(besideY, card.height, screen.height);

    for (const side of sides) {
        if (side === "right") {
            const x = target.x + target.width + GAP;
            if (x + card.width + EDGE <= screen.width) return { x, y: centerY };
        }
        if (side === "left") {
            const x = target.x - GAP - card.width;
            if (x >= EDGE) return { x, y: centerY };
        }
        if (side === "bottom") {
            const y = target.y + target.height + GAP;
            if (y + card.height + EDGE <= screen.height) return { x: centerX, y };
        }
        if (side === "top") {
            const y = target.y - GAP - card.height;
            if (y >= EDGE) return { x: centerX, y };
        }
    }
    return middle;
}
