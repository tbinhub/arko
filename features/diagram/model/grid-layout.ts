import {
    GROUP_BOTTOM_PADDING,
    GROUP_HORIZONTAL_PADDING,
    GROUP_TOP_PADDING,
} from "@/features/diagram/nodes/group/group-node.constants";
import type { DiagramEdge, DiagramNode } from "./types";

export type GridCell = { row: number; col: number };

// Room between columns and rows before groups and labels add their own share
export const GRID_GAPS = {
    compact: { column: 48, row: 36 },
    normal: { column: 64, row: 48 },
    spacious: { column: 96, row: 72 },
} as const;
export type GridSpacing = keyof typeof GRID_GAPS;
// Rough width of one character of a group title and the room around it
const TITLE_CHAR = 10;
const TITLE_ROOM = 44;
// Rough width of one character of a line label
const LABEL_CHAR = 7;
// Room for the arrow head and a short bare stretch of line on each side of a label
const LABEL_ROOM = 64;
// Room for a line that turns inside one gap, so both of its bends keep their full curve and the
// arrow head has a straight run to land on
const BEND_ROOM = 60;

type Rect = { left: number; top: number; right: number; bottom: number };

function labelNeed(label: string | undefined) {
    return label ? label.length * LABEL_CHAR + LABEL_ROOM : 0;
}

// Checks that every group covers a clean block of cells
// A group may not reach over a node that is not inside it and two groups either nest or keep apart
export function checkGridCells(
    nodes: readonly DiagramNode[],
    cells: ReadonlyMap<string, GridCell>,
): string[] {
    const problems: string[] = [];
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const taken = new Map<string, string>();
    for (const [id, cell] of cells) {
        const key = `${cell.row},${cell.col}`;
        const other = taken.get(key);
        if (other) {
            problems.push(
                `nodes "${other}" and "${id}" both sit at row ${cell.row} col ${cell.col}. Give every node its own cell.`,
            );
        } else taken.set(key, id);
    }
    const placed = [...cells];
    for (let i = 0; i < placed.length; i += 1) {
        for (let j = i + 1; j < placed.length; j += 1) {
            const [a, ca] = placed[i];
            const [b, cb] = placed[j];
            if (ca.row === cb.row && ca.col === cb.col) continue;
            const sameCol = ca.col === cb.col && Math.abs(ca.row - cb.row) < 1;
            const sameRow = ca.row === cb.row && Math.abs(ca.col - cb.col) < 1;
            if (sameCol || sameRow) {
                problems.push(
                    `nodes "${a}" and "${b}" sit closer than one cell apart in a ${sameCol ? "col" : "row"}. A half step is only for a node that has no neighbour beside it in that col or row.`,
                );
            }
        }
    }
    const ranges = groupRanges(nodes, cells);
    const insideOf = (id: string, group: string) => {
        for (let at = byId.get(id)?.parentId; at; at = byId.get(at)?.parentId) {
            if (at === group) return true;
        }
        return false;
    };
    for (const [group, range] of ranges) {
        for (const [id, cell] of cells) {
            if (insideOf(id, group)) continue;
            if (
                cell.row >= range.top &&
                cell.row <= range.bottom &&
                cell.col >= range.left &&
                cell.col <= range.right
            ) {
                problems.push(
                    `group "${group}" spans rows ${range.top} to ${range.bottom} and cols ${range.left} to ${range.right} so it covers node "${id}" which is not in it. Move "${id}" outside that block or put it in the group.`,
                );
            }
        }
    }
    const groups = [...ranges.keys()];
    for (let i = 0; i < groups.length; i += 1) {
        for (let j = i + 1; j < groups.length; j += 1) {
            const a = groups[i];
            const b = groups[j];
            if (insideOf(a, b) || insideOf(b, a)) continue;
            const ra = ranges.get(a)!;
            const rb = ranges.get(b)!;
            const apart =
                ra.right < rb.left ||
                rb.right < ra.left ||
                ra.bottom < rb.top ||
                rb.bottom < ra.top;
            if (!apart) {
                problems.push(
                    `groups "${a}" and "${b}" overlap on the grid. Give them separate rows or cols.`,
                );
            }
        }
    }
    return problems;
}

// The block of cells each group covers through all the nodes inside it
function groupRanges(nodes: readonly DiagramNode[], cells: ReadonlyMap<string, GridCell>) {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const ranges = new Map<string, Rect>();
    for (const [id, cell] of cells) {
        for (let at = byId.get(id)?.parentId; at; at = byId.get(at)?.parentId) {
            const range = ranges.get(at);
            ranges.set(
                at,
                range
                    ? {
                          left: Math.min(range.left, cell.col),
                          right: Math.max(range.right, cell.col),
                          top: Math.min(range.top, cell.row),
                          bottom: Math.max(range.bottom, cell.row),
                      }
                    : { left: cell.col, right: cell.col, top: cell.row, bottom: cell.row },
            );
        }
    }
    return ranges;
}

// Places every node in the middle of its cell and sizes every group around its nodes
// Columns and rows take the size of their biggest node and the gaps grow where group borders
// and line labels need room so the result stays even and tidy
export function layoutOnGrid(
    nodes: readonly DiagramNode[],
    edges: readonly DiagramEdge[],
    given: ReadonlyMap<string, GridCell>,
    spacing: GridSpacing = "normal",
): DiagramNode[] {
    const COLUMN_GAP: number = GRID_GAPS[spacing].column;
    const ROW_GAP: number = GRID_GAPS[spacing].row;
    // Rows and columns with nothing in them are dropped so the agent may skip numbers freely
    // A half step sits midway between two used whole numbers and only gets a line of its own
    // when one of those two is not used
    const wholeRows = new Set(
        [...given.values()].filter((cell) => Number.isInteger(cell.row)).map((cell) => cell.row),
    );
    const wholeCols = new Set(
        [...given.values()].filter((cell) => Number.isInteger(cell.col)).map((cell) => cell.col),
    );
    const between = (value: number, whole: ReadonlySet<number>) =>
        !Number.isInteger(value) && whole.has(Math.floor(value)) && whole.has(Math.ceil(value));
    const ranked = (values: number[], whole: ReadonlySet<number>) =>
        [...new Set(values.filter((value) => !between(value, whole)))].sort((a, b) => a - b);
    const usedRows = ranked(
        [...given.values()].map((cell) => cell.row),
        wholeRows,
    );
    const usedCols = ranked(
        [...given.values()].map((cell) => cell.col),
        wholeCols,
    );
    const slot = (value: number, used: number[], whole: ReadonlySet<number>) =>
        between(value, whole)
            ? (used.indexOf(Math.floor(value)) + used.indexOf(Math.ceil(value))) / 2
            : used.indexOf(value);
    const cells = new Map(
        [...given].map(([id, cell]) => [
            id,
            {
                row: slot(cell.row, usedRows, wholeRows),
                col: slot(cell.col, usedCols, wholeCols),
            },
        ]),
    );
    const byId = new Map(nodes.map((node) => [node.id, node]));
    // A node between two lines counts for both of them when groups claim room
    const ranges = new Map(
        [...groupRanges(nodes, cells)].map(([id, range]) => [
            id,
            {
                left: Math.floor(range.left),
                right: Math.ceil(range.right),
                top: Math.floor(range.top),
                bottom: Math.ceil(range.bottom),
            },
        ]),
    );
    const columns = Math.ceil(Math.max(...[...cells.values()].map((cell) => cell.col))) + 1;
    const rows = Math.ceil(Math.max(...[...cells.values()].map((cell) => cell.row))) + 1;

    const colWidth = Array.from({ length: columns }, () => 0);
    const rowHeight = Array.from({ length: rows }, () => 0);
    for (const [id, cell] of cells) {
        const node = byId.get(id)!;
        if (Number.isInteger(cell.col)) {
            colWidth[cell.col] = Math.max(colWidth[cell.col], node.width ?? 0);
        }
        if (Number.isInteger(cell.row)) {
            rowHeight[cell.row] = Math.max(rowHeight[cell.row], node.height ?? 0);
        }
    }

    // A gap after each column and row that leaves room for borders of groups that end or start there
    const gapAfterCol = Array.from({ length: columns }, () => COLUMN_GAP);
    const gapAfterRow = Array.from({ length: rows }, () => ROW_GAP);
    // Borders only add up where groups stack in the same column or row so groups that sit side
    // by side share one gap instead of each pushing it wider
    const borderNeed = (gap: number, across: number, alongRows: boolean) => {
        let most = 0;
        for (let line = 0; line < across; line += 1) {
            let need = 0;
            for (const range of ranges.values()) {
                const covers = alongRows
                    ? line >= range.left && line <= range.right
                    : line >= range.top && line <= range.bottom;
                if (!covers) continue;
                const [start, end] = alongRows
                    ? [range.top, range.bottom]
                    : [range.left, range.right];
                if (end === gap)
                    need += alongRows ? GROUP_BOTTOM_PADDING : GROUP_HORIZONTAL_PADDING;
                if (start === gap + 1)
                    need += alongRows ? GROUP_TOP_PADDING : GROUP_HORIZONTAL_PADDING;
            }
            most = Math.max(most, need);
        }
        return most;
    };
    for (let col = 0; col < columns - 1; col += 1) gapAfterCol[col] += borderNeed(col, rows, false);
    for (let row = 0; row < rows - 1; row += 1) gapAfterRow[row] += borderNeed(row, columns, true);
    const leadX = borderNeed(-1, rows, false);
    const leadY = borderNeed(-1, columns, true);
    // A line that turns between neighbouring cells runs its bend inside the gap between them
    for (const edge of edges) {
        const a = cells.get(edge.source);
        const b = cells.get(edge.target);
        if (!a || !b) continue;
        if (a.row !== b.row && a.col !== b.col) {
            if (
                Number.isInteger(a.col) &&
                Number.isInteger(b.col) &&
                Math.abs(a.col - b.col) === 1
            ) {
                const gap = Math.min(a.col, b.col);
                gapAfterCol[gap] = Math.max(gapAfterCol[gap], BEND_ROOM);
            }
            if (
                Number.isInteger(a.row) &&
                Number.isInteger(b.row) &&
                Math.abs(a.row - b.row) === 1
            ) {
                const gap = Math.min(a.row, b.row);
                gapAfterRow[gap] = Math.max(gapAfterRow[gap], BEND_ROOM);
            }
        }
    }
    // A label on a line between neighbouring cells needs the gap to be at least as long as it is
    for (const edge of edges) {
        const a = cells.get(edge.source);
        const b = cells.get(edge.target);
        const need = labelNeed(edge.data?.label);
        if (!a || !b || !need) continue;
        if (a.row === b.row && Math.abs(a.col - b.col) === 1) {
            const gap = Math.min(a.col, b.col);
            gapAfterCol[gap] = Math.max(gapAfterCol[gap], need);
        }
        if (a.col === b.col && Math.abs(a.row - b.row) === 1) {
            const gap = Math.min(a.row, b.row);
            gapAfterRow[gap] = Math.max(gapAfterRow[gap], need);
        }
    }

    // A node that serves lines above and below should be as far from the top one as from the
    // bottom one, so a gap widened for a label on one side is matched on the other
    const centreAt = (sizes: number[], gaps: number[], lead: number, index: number) => {
        let at = lead;
        for (let step = 0; step < index; step += 1) at += sizes[step] + gaps[step];
        return at + sizes[index] / 2;
    };
    const balance = (alongRows: boolean) => {
        const sizes = alongRows ? rowHeight : colWidth;
        const gaps = alongRows ? gapAfterRow : gapAfterCol;
        const lead = alongRows ? leadY : leadX;
        const place = (cell: GridCell) => (alongRows ? cell.row : cell.col);
        const across = (cell: GridCell) => (alongRows ? cell.col : cell.row);
        for (let pass = 0; pass < 4; pass += 1) {
            let moved = false;
            for (const [id, own] of cells) {
                if (!Number.isInteger(place(own))) continue;
                const partners = new Set<string>();
                for (const edge of edges) {
                    if (edge.source === id) partners.add(edge.target);
                    if (edge.target === id) partners.add(edge.source);
                }
                // Partners are grouped by the line they sit on across the axis
                const lines = new Map<number, number[]>();
                for (const other of partners) {
                    const cell = cells.get(other);
                    if (!cell || across(cell) === across(own) || !Number.isInteger(place(cell))) {
                        continue;
                    }
                    lines.set(across(cell), [...(lines.get(across(cell)) ?? []), place(cell)]);
                }
                for (const spots of lines.values()) {
                    const first = Math.min(...spots);
                    const last = Math.max(...spots);
                    const middle = place(own);
                    if (spots.length < 2 || first >= middle || last <= middle) continue;
                    const before =
                        centreAt(sizes, gaps, lead, middle) - centreAt(sizes, gaps, lead, first);
                    const after =
                        centreAt(sizes, gaps, lead, last) - centreAt(sizes, gaps, lead, middle);
                    if (Math.abs(before - after) < 1) continue;
                    if (before < after) gaps[middle - 1] += after - before;
                    else gaps[last - 1] += before - after;
                    moved = true;
                }
            }
            if (!moved) break;
        }
    };
    balance(true);
    balance(false);

    const colLeft: number[] = [];
    let x = leadX;
    for (let col = 0; col < columns; col += 1) {
        colLeft.push(x);
        x += colWidth[col] + gapAfterCol[col];
    }
    const rowTop: number[] = [];
    let y = leadY;
    for (let row = 0; row < rows; row += 1) {
        rowTop.push(y);
        y += rowHeight[row] + gapAfterRow[row];
    }

    // The middle of a line or of the space between two lines
    const centreOf = (starts: number[], sizes: number[], at: number) => {
        const centre = (index: number) => starts[index] + sizes[index] / 2;
        return Number.isInteger(at)
            ? centre(at)
            : (centre(Math.floor(at)) + centre(Math.ceil(at))) / 2;
    };

    // Absolute boxes for nodes first and then for groups from the deepest up
    const absolute = new Map<string, Rect>();
    for (const [id, cell] of cells) {
        const node = byId.get(id)!;
        const width = node.width ?? 0;
        const height = node.height ?? 0;
        const left = Math.round(centreOf(colLeft, colWidth, cell.col) - width / 2);
        const top = Math.round(centreOf(rowTop, rowHeight, cell.row) - height / 2);
        absolute.set(id, { left, top, right: left + width, bottom: top + height });
    }
    const depthOf = (id: string) => {
        let depth = 0;
        for (let at = byId.get(id)?.parentId; at; at = byId.get(at)?.parentId) depth += 1;
        return depth;
    };
    const groups = nodes
        .filter((node) => node.type === "group")
        .sort((a, b) => depthOf(b.id) - depthOf(a.id));
    for (const group of groups) {
        const inner = nodes
            .filter((node) => node.parentId === group.id)
            .map((node) => absolute.get(node.id))
            .filter((rect): rect is Rect => Boolean(rect));
        if (!inner.length) continue;
        let left = Math.min(...inner.map((rect) => rect.left)) - GROUP_HORIZONTAL_PADDING;
        let right = Math.max(...inner.map((rect) => rect.right)) + GROUP_HORIZONTAL_PADDING;
        // The title sits on the top border and is cut off when the group is narrower than it
        const title = (group.data as { title?: string }).title ?? "";
        const grow = title.length * TITLE_CHAR + TITLE_ROOM - (right - left);
        if (grow > 0) {
            left -= Math.ceil(grow / 2);
            right += Math.floor(grow / 2);
        }
        absolute.set(group.id, {
            left,
            top: Math.min(...inner.map((rect) => rect.top)) - GROUP_TOP_PADDING,
            right,
            bottom: Math.max(...inner.map((rect) => rect.bottom)) + GROUP_BOTTOM_PADDING,
        });
    }

    return nodes.map((node) => {
        const rect = absolute.get(node.id);
        if (!rect) return node;
        const parent = node.parentId ? absolute.get(node.parentId) : undefined;
        const position = {
            x: rect.left - (parent?.left ?? 0),
            y: rect.top - (parent?.top ?? 0),
        };
        return node.type === "group"
            ? { ...node, position, width: rect.right - rect.left, height: rect.bottom - rect.top }
            : { ...node, position };
    }) as DiagramNode[];
}
