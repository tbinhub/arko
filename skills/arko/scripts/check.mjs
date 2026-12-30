#!/usr/bin/env node
// Checks an arko spec file before the user imports it
// Usage is node check.mjs diagram.arko
// Errors stop the import in Arko and warnings point at layout that will look cluttered
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const file = process.argv[2];
if (!file) {
    console.log("Usage: node check.mjs <file.arko>");
    process.exit(2);
}

const errors = [];
const warnings = [];
const error = (text) => errors.push(text);
const warn = (text) => warnings.push(text);

// Icon names come from the icon list next to this script
const iconList = readFileSync(join(here, "..", "references", "icons.md"), "utf8");
const icons = new Map();
for (const match of iconList.matchAll(/^- `([^`]+)`\s*(.*)$/gm)) {
    icons.set(match[1], match[2].trim());
}
// Whole icon packs are written in their own file without labels
const packList = readFileSync(join(here, "..", "references", "more-icons.md"), "utf8");
for (const match of packList.matchAll(/`((?:lc|tb):[^`]+)`/g)) icons.set(match[1], "");

const nodeColors = [
    "default",
    "slate",
    "red",
    "orange",
    "amber",
    "lime",
    "green",
    "teal",
    "cyan",
    "blue",
    "indigo",
    "violet",
    "pink",
    "fuchsia",
];
const groupColors = [
    "gray",
    "red",
    "orange",
    "amber",
    "lime",
    "green",
    "teal",
    "cyan",
    "blue",
    "indigo",
    "violet",
    "fuchsia",
    "pink",
    "rose",
];
const nodeColorAliases = ["gray", "grey", "rose", "purple", "yellow", "emerald", "sky", "none"];
const groupColorAliases = [
    "slate",
    "grey",
    "default",
    "none",
    "purple",
    "yellow",
    "emerald",
    "sky",
];
const allColors = new Set([...nodeColors, ...groupColors, ...nodeColorAliases]);

function distance(a, b) {
    const row = Array.from({ length: b.length + 1 }, (_, index) => index);
    for (let i = 1; i <= a.length; i += 1) {
        let previous = row[0];
        row[0] = i;
        for (let j = 1; j <= b.length; j += 1) {
            const kept = row[j];
            row[j] = Math.min(
                row[j] + 1,
                row[j - 1] + 1,
                previous + (a[i - 1] === b[j - 1] ? 0 : 1),
            );
            previous = kept;
        }
    }
    return row[b.length];
}

// Suggests icons whose name or library label is close to the wanted one
function suggestIcons(wanted) {
    const key = wanted
        .toLowerCase()
        .replace(/^[a-z0-9]+:/, "")
        .replace(/[^a-z0-9]/g, "");
    const scored = [];
    for (const [name, label] of icons) {
        const bare = name.replace(/^[a-z0-9]+:/, "").replace(/[^a-z0-9]/g, "");
        const text = label.toLowerCase().replace(/[^a-z0-9]/g, "");
        let score = Math.min(distance(key, bare), distance(key, text));
        if (key.length >= 3 && (bare.includes(key) || text.includes(key)))
            score = Math.min(score, 1);
        if (key.length >= 4 && key.includes(bare) && bare.length >= 4) score = Math.min(score, 2);
        scored.push([score, name]);
    }
    scored.sort((a, b) => a[0] - b[0]);
    const limit = Math.max(2, Math.floor(key.length / 3));
    return scored
        .filter(([score]) => score <= limit)
        .slice(0, 4)
        .map(([, name]) => name);
}

let spec;
try {
    spec = JSON.parse(readFileSync(file, "utf8"));
} catch (problem) {
    console.log(`ERROR the file is not valid JSON. ${problem.message}`);
    process.exit(1);
}

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
if (!isObject(spec)) {
    console.log("ERROR the file must hold one JSON object.");
    process.exit(1);
}
if (spec.format !== "arko-spec") error(`"format" must be "arko-spec".`);
if (spec.version !== 1) error(`"version" must be the number 1.`);
const topKeys = [
    "$schema",
    "format",
    "version",
    "title",
    "direction",
    "spacing",
    "nodes",
    "groups",
    "edges",
];
for (const key of Object.keys(spec))
    if (!topKeys.includes(key)) error(`unknown top level field "${key}".`);

const list = (field) => {
    const value = spec[field];
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
        error(`"${field}" must be a list.`);
        return [];
    }
    return value;
};
const nodes = list("nodes").filter(isObject);
const groups = list("groups").filter(isObject);
const edges = list("edges").filter(isObject);
if (nodes.length === 0) error(`"nodes" needs at least one node.`);

const ids = new Map();
for (const [kind, items] of [
    ["groups", groups],
    ["nodes", nodes],
]) {
    items.forEach((item, index) => {
        if (typeof item.id !== "string" || !item.id.trim())
            return error(`${kind}[${index}] needs a text "id".`);
        if (ids.has(item.id)) error(`${kind}[${index}] reuses the id "${item.id}".`);
        else ids.set(item.id, kind);
    });
}
const groupIds = new Set(groups.map((group) => group.id));
const nodeIds = new Set(nodes.map((node) => node.id));
const sequenceIds = new Set(
    nodes
        .filter((node) => node.kind === "sequence" || node.sequence !== undefined)
        .map((node) => node.id),
);

const checkKeys = (where, item, allowed) => {
    for (const key of Object.keys(item))
        if (!allowed.includes(key))
            error(`${where} has unknown field "${key}". Allowed are ${allowed.join(", ")}.`);
};
const checkLabel = (where, item, max) => {
    if (typeof item.label !== "string" || !item.label.trim())
        error(`${where} needs a text "label".`);
    else if (item.label.length > max) error(`${where} label is longer than ${max} characters.`);
};
const checkParent = (where, parent) => {
    if (parent === undefined) return;
    if (groupIds.has(parent)) return;
    if (nodeIds.has(parent))
        return error(`${where} uses "${parent}" as its group but that is a node.`);
    if (allColors.has(String(parent).toLowerCase())) {
        return error(
            `${where} has "group": "${parent}" which is a color. Write "color": "${parent}" for a color. "group" only takes the id of an entry in "groups".`,
        );
    }
    error(`${where} uses the group "${parent}" that is not listed in "groups".`);
};

groups.forEach((group, index) => {
    const where = `groups[${index}] ("${group.id}")`;
    checkKeys(where, group, [
        "id",
        "label",
        "group",
        "color",
        "description",
        "transparent",
        "locked",
        "icon",
        "frame",
        "x",
        "y",
        "width",
        "height",
    ]);
    checkLabel(where, group, 80);
    if (
        group.color !== undefined &&
        ![...groupColors, ...groupColorAliases].includes(String(group.color).toLowerCase())
    ) {
        error(
            `${where} color "${group.color}" is not a group color. Use one of ${groupColors.join(", ")}.`,
        );
    }
    checkParent(where, group.group);
});

const messageTypes = ["sync", "async", "reply"];
const fragmentTypes = ["alt", "opt", "loop", "par", "break", "critical"];
const splittable = ["alt", "par", "critical"];

const participantShapes = ["rectangle", "actor", "database", "queue"];

// A sequence node holds its own participants and messages
function checkSequence(where, node) {
    const value = node.sequence;
    if (!isObject(value))
        return error(`${where} needs a "sequence" object with "participants" and "messages".`);
    const listed = Array.isArray(value.participants) ? value.participants : [];
    if (listed.length < 1 || listed.length > 20)
        error(`${where} "participants" must list 1 to 20 participants.`);
    const names = new Set();
    listed.forEach((item, index) => {
        const spot = `${where} participants[${index}]`;
        const id = typeof item === "string" ? item : item?.id;
        if (typeof id !== "string" || !id.trim()) return error(`${spot} needs a text "id".`);
        if (names.has(id)) error(`${spot} reuses the id "${id}".`);
        names.add(id);
        if (item?.shape !== undefined && !participantShapes.includes(item.shape))
            error(`${spot} shape "${item.shape}" must be one of ${participantShapes.join(", ")}.`);
        if (item?.icon !== undefined && !icons.has(item.icon))
            error(`${spot} icon "${item.icon}" is not in the icon list.`);
    });
    const known = (spot, field, id) => {
        if (!names.has(id))
            error(`${spot} "${field}" uses the participant "${id}" that is not listed.`);
    };
    const walk = (spot, steps) => {
        if (!Array.isArray(steps)) return error(`${spot} must be a list of messages.`);
        steps.forEach((step, index) => {
            const at = `${spot}[${index}]`;
            if (!isObject(step)) return error(`${at} must be an object.`);
            if (step.fragment !== undefined) {
                const kind = String(step.fragment).toLowerCase();
                if (!fragmentTypes.includes(kind))
                    error(`${at} "fragment" must be one of ${fragmentTypes.join(", ")}.`);
                walk(`${at} messages`, step.messages);
                if (step.else === undefined) return;
                if (!splittable.includes(kind) || !Array.isArray(step.else))
                    return error(`${at} "else" is only for ${splittable.join(", ")} as a list.`);
                step.else.forEach((section, order) =>
                    walk(`${at} else[${order}] messages`, section?.messages),
                );
                return;
            }
            if (step.note !== undefined) {
                const over = Array.isArray(step.over) ? step.over : [step.over];
                return over.forEach((id) => known(at, "over", id));
            }
            known(at, "from", step.from);
            known(at, "to", step.to);
            if (step.type !== undefined && !messageTypes.includes(String(step.type).toLowerCase()))
                error(`${at} "type" must be one of ${messageTypes.join(", ")}.`);
        });
    };
    walk(`${where} messages`, value.messages ?? []);
}

const cells = new Map();
// Nodes on a half row or half col sit between two whole lines
const halfCells = new Map();
nodes.forEach((node, index) => {
    const where = `nodes[${index}] ("${node.id}")`;
    checkKeys(where, node, [
        "id",
        "label",
        "icon",
        "group",
        "color",
        "description",
        "layout",
        "frame",
        "size",
        "row",
        "col",
        "locked",
        "style",
        "x",
        "y",
        "width",
        "height",
        "kind",
        "shape",
        "fontSize",
        "align",
        "bold",
        "class",
        "table",
        "sequence",
    ]);
    if (node.kind === "sequence" || node.sequence !== undefined) checkSequence(where, node);
    const drawn =
        ["shape", "text", "note", "label", "box"].includes(String(node.kind)) ||
        node.shape !== undefined;
    const oneOf = (field, allowed) => {
        if (node[field] !== undefined && !allowed.includes(String(node[field]).toLowerCase()))
            error(`${where} "${field}" must be one of ${allowed.join(", ")}.`);
    };
    oneOf("layout", [
        "stack",
        "inline",
        "text",
        "icon",
        "vertical",
        "horizontal",
        "text-only",
        "icon-only",
        "row",
    ]);
    oneOf("frame", [
        "card",
        "outline",
        "plain",
        "circle",
        "dashed",
        "box",
        "solid",
        "none",
        "frameless",
        "transparent",
        "round",
    ]);
    oneOf("size", ["sm", "md", "lg", "small", "medium", "large"]);
    if (!drawn) checkLabel(where, node, 80);
    if (typeof node.description === "string" && node.description.length > 240)
        error(`${where} description is longer than 240 characters.`);
    if (
        node.color !== undefined &&
        ![...nodeColors, ...nodeColorAliases].includes(String(node.color).toLowerCase())
    ) {
        error(
            `${where} color "${node.color}" is not a node color. Use one of ${nodeColors.join(", ")}.`,
        );
    }
    checkParent(where, node.group);
    if (!drawn && node.icon !== undefined && !icons.has(node.icon)) {
        const near = suggestIcons(String(node.icon));
        error(
            `${where} icon "${node.icon}" is not in the icon list.${near.length ? ` Close names are ${near.map((name) => `"${name}"`).join(", ")}.` : " Search references/icons.md for a fitting name or use a generic icon."}`,
        );
    }
    const whole = (value) => Number.isInteger(value) && value >= 0 && value <= 99;
    const half = (value) => Number.isInteger(value * 2) && value >= 0 && value <= 99;
    if (node.row !== undefined && !half(node.row))
        error(`${where} "row" must be a whole or half number from 0 to 99.`);
    if (node.col !== undefined && !half(node.col))
        error(`${where} "col" must be a whole or half number from 0 to 99.`);
    if ((node.row === undefined) !== (node.col === undefined))
        error(`${where} needs both "row" and "col".`);
    if (whole(node.row) && whole(node.col)) cells.set(node.id, { row: node.row, col: node.col });
    else if (half(node.row) && half(node.col))
        halfCells.set(node.id, { row: node.row, col: node.col });
});

const used = new Set([...groups, ...nodes].map((item) => item.group).filter(Boolean));
for (const group of groups) {
    if (!used.has(group.id) && !group.frame) error(`group "${group.id}" is empty.`);
}

const placedCount = cells.size + halfCells.size;
const onGrid = placedCount > 0 && placedCount === nodes.length;
if (placedCount > 0 && !onGrid) {
    error(
        `some nodes have "row" and "col" and others do not. Missing on ${nodes
            .filter((node) => !cells.has(node.id) && !halfCells.has(node.id))
            .map((node) => node.id)
            .join(", ")}.`,
    );
}
if (placedCount === 0 && nodes.length > 4 && !nodes.some((node) => node.x !== undefined))
    warn(`no node has "row" and "col". Place every node on the grid for a clean layout.`);

const edgeColorSet = new Set([...nodeColors, ...nodeColorAliases]);
edges.forEach((edge, index) => {
    const where = `edges[${index}]`;
    checkKeys(where, edge, [
        "from",
        "to",
        "label",
        "color",
        "line",
        "shape",
        "arrow",
        "width",
        "head",
        "animated",
        "source",
        "target",
        "labelColor",
        "metadata",
        "startHead",
        "endHead",
        "relationship",
        "fromMultiplicity",
        "toMultiplicity",
        "animation",
        "fromColumn",
        "toColumn",
        "onDelete",
        "onUpdate",
    ]);
    if (edge.width !== undefined && ![1, 2, 3].includes(edge.width))
        error(`${where} "width" must be 1, 2 or 3.`);
    if (
        edge.head !== undefined &&
        ![
            "closed",
            "open",
            "dot",
            "diamond",
            "triangle",
            "hollow-diamond",
            "arrow",
            "arrow-closed",
            "arrow-open",
            "circle",
            "triangle-open",
            "diamond-open",
        ].includes(edge.head)
    )
        error(`${where} "head" must be closed, open, dot, diamond, triangle or hollow-diamond.`);
    for (const field of ["from", "to"]) {
        const id = edge[field] ?? edge[field === "from" ? "source" : "target"];
        if (groupIds.has(id))
            error(`${where} "${field}" points at the group "${id}". Lines connect nodes only.`);
        else if (!nodeIds.has(id))
            error(`${where} "${field}" uses the node "${id}" that does not exist.`);
        else if (sequenceIds.has(id))
            error(`${where} "${field}" points at the sequence "${id}". Lines cannot join it.`);
    }
    if (
        edge.color !== undefined &&
        !edgeColorSet.has(String(edge.color).toLowerCase()) &&
        !/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(String(edge.color))
    )
        error(`${where} color "${edge.color}" is not a line color.`);
    if (edge.line !== undefined && !["solid", "dashed", "dotted"].includes(edge.line))
        error(`${where} "line" must be solid, dashed or dotted.`);
    if (edge.shape !== undefined && !["auto", "bezier", "straight", "step"].includes(edge.shape))
        error(`${where} "shape" must be auto, bezier, straight or step.`);
    if (edge.arrow !== undefined && !["forward", "back", "both", "none"].includes(edge.arrow))
        error(`${where} "arrow" must be forward, back, both or none.`);
    if (edge.animated !== undefined && typeof edge.animated !== "boolean")
        error(`${where} "animated" must be true or false.`);
    if (typeof edge.label === "string" && edge.label.trim().split(/\s+/).length > 3)
        warn(`${where} label "${edge.label}" has more than three words.`);
});

// Group blocks on the grid must be clean rectangles
const parentOf = new Map([...groups, ...nodes].map((item) => [item.id, item.group]));
const inside = (id, group) => {
    for (let at = parentOf.get(id); at; at = parentOf.get(at)) if (at === group) return true;
    return false;
};
if (onGrid) {
    // A node on a half step needs the cells beside it in that col or row to be free
    const everyCell = [...cells, ...halfCells];
    for (let i = 0; i < everyCell.length; i += 1) {
        for (let j = i + 1; j < everyCell.length; j += 1) {
            const [a, ca] = everyCell[i];
            const [b, cb] = everyCell[j];
            const sameCol = ca.col === cb.col && ca.row !== cb.row && Math.abs(ca.row - cb.row) < 1;
            const sameRow = ca.row === cb.row && ca.col !== cb.col && Math.abs(ca.col - cb.col) < 1;
            const same = ca.row === cb.row && ca.col === cb.col;
            if (sameCol || sameRow || (same && (halfCells.has(a) || halfCells.has(b))))
                error(
                    `nodes "${a}" and "${b}" sit closer than one cell apart. A half step is only for a node with no neighbour beside it in that ${sameRow ? "row" : "col"}.`,
                );
        }
    }
    const taken = new Map();
    for (const [id, cell] of cells) {
        const key = `${cell.row},${cell.col}`;
        if (taken.has(key))
            error(
                `nodes "${taken.get(key)}" and "${id}" both sit at row ${cell.row} col ${cell.col}.`,
            );
        else taken.set(key, id);
    }
    const ranges = new Map();
    for (const [id, cell] of cells) {
        for (let at = parentOf.get(id); at && groupIds.has(at); at = parentOf.get(at)) {
            const range = ranges.get(at) ?? {
                top: cell.row,
                bottom: cell.row,
                left: cell.col,
                right: cell.col,
            };
            range.top = Math.min(range.top, cell.row);
            range.bottom = Math.max(range.bottom, cell.row);
            range.left = Math.min(range.left, cell.col);
            range.right = Math.max(range.right, cell.col);
            ranges.set(at, range);
        }
    }
    for (const [group, range] of ranges) {
        for (const [id, cell] of cells) {
            if (inside(id, group)) continue;
            if (
                cell.row >= range.top &&
                cell.row <= range.bottom &&
                cell.col >= range.left &&
                cell.col <= range.right
            ) {
                error(
                    `group "${group}" spans rows ${range.top} to ${range.bottom} and cols ${range.left} to ${range.right} so it covers node "${id}" which is not in it.`,
                );
            }
        }
    }
    const names = [...ranges.keys()];
    for (let i = 0; i < names.length; i += 1) {
        for (let j = i + 1; j < names.length; j += 1) {
            const [a, b] = [names[i], names[j]];
            if (inside(a, b) || inside(b, a)) continue;
            const [ra, rb] = [ranges.get(a), ranges.get(b)];
            if (!(
                ra.right < rb.left ||
                rb.right < ra.left ||
                ra.bottom < rb.top ||
                rb.bottom < ra.top
            ))
                error(`groups "${a}" and "${b}" overlap on the grid.`);
        }
    }
}

// Layout advice only runs when the file is valid
let summary = "";
if (errors.length === 0) {
    const count = nodes.length;
    if (count > 25)
        warn(
            `${count} nodes is too many for one diagram. Keep 6 to 15 for an overview or up to 25 for a detailed view, or split it.`,
        );
    if (edges.length > count + 3)
        warn(
            `${edges.length} lines for ${count} nodes. Draw only the main flows, about one line per node.`,
        );
    const incoming = new Map();
    for (const edge of edges) {
        const to = edge.to ?? edge.target;
        incoming.set(to, (incoming.get(to) ?? 0) + 1);
    }
    for (const [id, total] of incoming)
        if (total > 4) warn(`node "${id}" receives ${total} lines. Keep it to four or fewer.`);
    if (onGrid) {
        const rowSet = [...new Set([...cells.values()].map((cell) => cell.row))].sort(
            (a, b) => a - b,
        );
        const colSet = [...new Set([...cells.values()].map((cell) => cell.col))].sort(
            (a, b) => a - b,
        );
        const rowAt = new Map(rowSet.map((value, index) => [value, index]));
        const colAt = new Map(colSet.map((value, index) => [value, index]));
        // A half step adds a line of its own only when the whole lines beside it are unused
        const lineCount = (set, key) => {
            const all = new Set(set);
            for (const cell of halfCells.values()) {
                const value = cell[key];
                if (Number.isInteger(value)) all.add(value);
                else if (!set.includes(Math.floor(value)) || !set.includes(Math.ceil(value)))
                    all.add(value);
            }
            return all.size;
        };
        const rows = lineCount(rowSet, "row");
        const cols = lineCount(colSet, "col");
        summary = ` on a grid of ${rows} rows and ${cols} cols`;
        if (count >= 6 && cols > rows * 3)
            warn(
                `the grid is ${cols} cols by ${rows} rows, a long thin strip. Move side parts above and below the main row or wrap the flow.`,
            );
        if (count >= 6 && rows > cols * 1.5 + 1)
            warn(
                `the grid is ${rows} rows by ${cols} cols, taller than wide. Turn the main flow into a row.`,
            );
        // Two groups stacked one above the other, such as two regions, are square on purpose
        const blockOf = new Map();
        for (const [id, cell] of cells) {
            for (let at = parentOf.get(id); at && groupIds.has(at); at = parentOf.get(at)) {
                const block = blockOf.get(at) ?? {
                    top: cell.row,
                    bottom: cell.row,
                    left: cell.col,
                    right: cell.col,
                };
                block.top = Math.min(block.top, cell.row);
                block.bottom = Math.max(block.bottom, cell.row);
                block.left = Math.min(block.left, cell.col);
                block.right = Math.max(block.right, cell.col);
                blockOf.set(at, block);
            }
        }
        const blocks = [...blockOf.values()];
        // A group title wider than its block gets cut off, roughly nine and a half pixels per character
        for (const group of groups) {
            const block = blockOf.get(group.id);
            if (!block || typeof group.label !== "string") continue;
            const span = colSet.filter((col) => col >= block.left && col <= block.right).length;
            const room = Math.floor((span * 120 + (span - 1) * 64 + 36) / 9.5);
            if (group.label.length > room)
                warn(
                    `group "${group.id}" label "${group.label}" is longer than its ${span} ${span === 1 ? "column" : "columns"} can show. Keep it to ${room} characters or fewer.`,
                );
        }
        // A grid or a group with many empty cells looks scattered
        if (count >= 8 && count / (rows * cols) < 0.45)
            warn(
                `only ${count} of ${rows * cols} cells hold a node, so the diagram looks scattered. Fill empty cells, merge parts or pull rows and cols together.`,
            );
        for (const group of groups) {
            const block = blockOf.get(group.id);
            if (!block) continue;
            const held = [...cells.entries()].filter(
                ([id]) => id !== group.id && inside(id, group.id),
            ).length;
            const total = (block.bottom - block.top + 1) * (block.right - block.left + 1);
            if (total >= 6 && held / total < 0.5)
                warn(
                    `group "${group.id}" covers ${total} cells and only ${held} hold a node, so it looks empty. Pull its nodes together or split the group.`,
                );
        }
        const stacked = blocks.some((a) =>
            blocks.some(
                (b) => a !== b && a.bottom < b.top && a.left <= b.right && b.left <= a.right,
            ),
        );
        if (count >= 8 && !stacked && rows >= 4 && cols <= rows && rows <= cols * 1.5 + 1)
            warn(
                `the grid is ${cols} cols by ${rows} rows, nearly square. Move a band or a side part next to the main row so the diagram is about twice as wide as tall.`,
            );
        const perCol = new Map();
        for (const cell of cells.values()) perCol.set(cell.col, (perCol.get(cell.col) ?? 0) + 1);
        // A column made only of parts that have a single line is a stack of leaves and may be longer
        const linesPerNode = new Map();
        for (const edge of edges) {
            for (const end of new Set([edge.from ?? edge.source, edge.to ?? edge.target]))
                linesPerNode.set(end, (linesPerNode.get(end) ?? 0) + 1);
        }
        const onlyLeaves = (col) =>
            [...cells].every(([id, cell]) => cell.col !== col || linesPerNode.get(id) === 1);
        for (const [col, total] of perCol) {
            if (total > (onlyLeaves(col) ? 7 : 5))
                warn(
                    `col ${col} holds ${total} nodes. Keep one to four per column, or up to seven when they are all leaves of one stack.`,
                );
        }
        const perRow = new Map();
        for (const cell of cells.values()) perRow.set(cell.row, (perRow.get(cell.row) ?? 0) + 1);
        // The main row has the most lines running along it and on a tie the most nodes
        const alongRow = new Map();
        for (const edge of edges) {
            const a = cells.get(edge.from ?? edge.source);
            const b = cells.get(edge.to ?? edge.target);
            if (a && b && a.row === b.row) alongRow.set(a.row, (alongRow.get(a.row) ?? 0) + 1);
        }
        const mainRow = [...perRow.entries()].sort(
            (a, b) => (alongRow.get(b[0]) ?? 0) - (alongRow.get(a[0]) ?? 0) || b[1] - a[1],
        )[0][0];
        const occupied = new Set(
            [...cells.values()].map((cell) => `${rowAt.get(cell.row)},${colAt.get(cell.col)}`),
        );
        const idAt = new Map(
            [...cells].map(([id, cell]) => [`${rowAt.get(cell.row)},${colAt.get(cell.col)}`, id]),
        );
        // Two nodes count as linked whichever way their line points
        const linked = new Set(
            edges.flatMap((edge) => {
                const [from, to] = [edge.from ?? edge.source, edge.to ?? edge.target];
                return [`${from}|${to}`, `${to}|${from}`];
            }),
        );
        // A path is blocked when a cell between the two ends holds a node
        const blocked = (path) => path.some(([row, col]) => occupied.has(`${row},${col}`));
        const span = (start, end) => {
            const steps = [];
            const step = Math.sign(end - start);
            for (let at = start + step; step !== 0 && at !== end; at += step) steps.push(at);
            return steps;
        };
        const far = [];
        for (const edge of edges) {
            const [from, to] = [
                cells.get(edge.from ?? edge.source),
                cells.get(edge.to ?? edge.target),
            ];
            if (!from || !to) continue;
            const [r1, c1, r2, c2] = [
                rowAt.get(from.row),
                colAt.get(from.col),
                rowAt.get(to.row),
                colAt.get(to.col),
            ];
            // Each line may bend once so it is fine when one of the two single bend paths is free
            const across = [
                ...span(c1, c2).map((col) => [r1, col]),
                ...(r1 !== r2 && c1 !== c2 ? [[r1, c2]] : []),
                ...span(r1, r2).map((row) => [row, c2]),
            ];
            const down = [
                ...span(r1, r2).map((row) => [row, c1]),
                ...(r1 !== r2 && c1 !== c2 ? [[r2, c1]] : []),
                ...span(c1, c2).map((col) => [r2, col]),
            ];
            // Between diagonal neighbours a line that shares the trunk of a straight sibling line
            // turns in the gap like a bus and still looks clean
            const touching = Math.abs(r1 - r2) === 1 && Math.abs(c1 - c2) === 1;
            const source = edge.from ?? edge.source;
            const target = edge.to ?? edge.target;
            const bus =
                touching &&
                (linked.has(`${source}|${idAt.get(`${r1},${c2}`)}`) ||
                    linked.has(`${idAt.get(`${r2},${c1}`)}|${target}`));
            if (!bus && blocked(across) && blocked(down)) far.push(`${source} -> ${target}`);
            if (
                from.row === mainRow &&
                to.row === mainRow &&
                to.col < from.col &&
                !["back", "both", "none"].includes(edge.arrow)
            ) {
                warn(
                    `line ${edge.from} -> ${edge.to} runs right to left on the main row. Point it the way the flow reads or move one end off the row.`,
                );
            }
        }
        // A part should be level with the middle of the partners it has in any one other column
        // so the lines leave it evenly above and below, and a half row is there for that
        const allEnds = (edge) => [edge.from ?? edge.source, edge.to ?? edge.target];
        const centred = new Set();
        for (const [id, cell] of cells) {
            const partners = new Set();
            for (const edge of edges) {
                const ends = allEnds(edge);
                if (ends.includes(id)) partners.add(ends.find((end) => end !== id) ?? id);
            }
            partners.delete(id);
            const byColumn = new Map();
            for (const other of partners) {
                const place = cells.get(other) ?? halfCells.get(other);
                if (!place || place.col === cell.col) continue;
                byColumn.set(place.col, [...(byColumn.get(place.col) ?? []), place.row]);
            }
            for (const [col, rowsOf] of byColumn) {
                if (rowsOf.length < 2 || new Set(rowsOf).size < 2) continue;
                const low = Math.min(...rowsOf);
                const high = Math.max(...rowsOf);
                const middle = Math.round(((low + high) / 2) * 2) / 2;
                if (Math.abs(cell.row - middle) >= 0.5 && !centred.has(id)) {
                    centred.add(id);
                    warn(
                        `node "${id}" connects to ${rowsOf.length} nodes in col ${col} on rows ${low} to ${high} but sits on row ${cell.row}. Level it with their middle, for example row ${middle}, so its lines leave evenly. Move other parts out of its way if the cell is taken.`,
                    );
                }
            }
        }
        // A node that fans out to a column of three or more should sit at the middle of that column
        const fans = new Map();
        for (const edge of edges) {
            const [from, to] = [
                cells.get(edge.from ?? edge.source),
                cells.get(edge.to ?? edge.target),
            ];
            if (!from || !to || to.col === from.col) continue;
            const key = `${edge.from ?? edge.source}|${to.col}`;
            fans.set(key, [...(fans.get(key) ?? []), rowAt.get(to.row)]);
        }
        for (const [key, rowsOut] of fans) {
            if (rowsOut.length < 3) continue;
            const id = key.split("|")[0];
            const own = rowAt.get(cells.get(id).row);
            const middle = (Math.min(...rowsOut) + Math.max(...rowsOut)) / 2;
            if (Math.abs(own - middle) >= 0.5) {
                warn(
                    `node "${id}" fans out to ${rowsOut.length} nodes in one column but is not level with their middle. Put it on the middle row of that stack. For an even count leave its own row empty in that column so the stack splits evenly above and below.`,
                );
            }
        }
        // A bent line to a part with few lines often turns straight when that part moves into
        // the row or column of its partner through a free cell
        const endsOf = (edge) => [edge.from ?? edge.source, edge.to ?? edge.target];
        const linesOf = new Map();
        for (const edge of edges) {
            for (const id of endsOf(edge)) linesOf.set(id, [...(linesOf.get(id) ?? []), edge]);
        }
        const partnerOf = (edge, id) => endsOf(edge).find((end) => end !== id) ?? id;
        // A node has four sides. Partners beyond that must form a fan, which is two or more
        // partners in one column with some above and some below the node, or else lines of
        // different partners are forced onto one side and run on top of each other
        for (const [id, own] of linesOf) {
            const cell = cells.get(id);
            if (!cell) continue;
            const partners = [...new Set(own.map((edge) => partnerOf(edge, id)))].filter(
                (other) => other !== id && cells.has(other),
            );
            if (partners.length <= 4) continue;
            const byCol = new Map();
            for (const other of partners) {
                const at = cells.get(other);
                if (at.col === cell.col) continue;
                byCol.set(at.col, [...(byCol.get(at.col) ?? []), at.row]);
            }
            let sides = partners.filter((other) => cells.get(other).col === cell.col).length;
            for (const rows of byCol.values()) {
                const balanced =
                    rows.some((row) => row < cell.row) && rows.some((row) => row > cell.row);
                if (rows.length >= 3 || (rows.length === 2 && balanced)) sides += 1;
                else sides += rows.length;
            }
            if (sides > 4) {
                warn(
                    `node "${id}" has ${partners.length} partners but only four sides, so lines of different partners will share a side and run on top of each other. Put two or more partners in one column with some above and some below its row, merge partners, or leave a line out and name it in a description.`,
                );
            }
        }
        const rawTaken = new Map([...cells].map(([id, cell]) => [`${cell.row},${cell.col}`, id]));
        const bent = (a, b) => a.row !== b.row && a.col !== b.col;
        const between = (a, b, at, self) => {
            const out = [];
            if (a.row === b.row) {
                for (const col of span(a.col, b.col)) out.push(`${a.row},${col}`);
            } else if (a.col === b.col) {
                for (const row of span(a.row, b.row)) out.push(`${row},${a.col}`);
            }
            return out.some((key) => at.has(key) && at.get(key) !== self);
        };
        const lineBlocked = (a, b, at, self, ends = []) => {
            if (!bent(a, b)) return between(a, b, at, self);
            const viaA = { row: a.row, col: b.col };
            const viaB = { row: b.row, col: a.col };
            // A diagonal neighbour that shares the trunk of a straight sibling line stays clean
            const [startId, endId] = ends;
            if (Math.abs(a.row - b.row) === 1 && Math.abs(a.col - b.col) === 1) {
                const cornerA = at.get(`${viaA.row},${viaA.col}`);
                const cornerB = at.get(`${viaB.row},${viaB.col}`);
                if (startId && cornerA && linked.has(`${startId}|${cornerA}`)) return false;
                if (endId && cornerB && linked.has(`${endId}|${cornerB}`)) return false;
            }
            const free = (via) =>
                !(at.has(`${via.row},${via.col}`) && at.get(`${via.row},${via.col}`) !== self) &&
                !between(a, via, at, self) &&
                !between(via, b, at, self);
            return !free(viaA) && !free(viaB);
        };
        const groupsStayClean = (id, cell) => {
            const moved = new Map(cells);
            moved.set(id, cell);
            const blocks = new Map();
            for (const [nodeId, at] of moved) {
                for (
                    let group = parentOf.get(nodeId);
                    group && groupIds.has(group);
                    group = parentOf.get(group)
                ) {
                    const block = blocks.get(group) ?? {
                        top: at.row,
                        bottom: at.row,
                        left: at.col,
                        right: at.col,
                    };
                    block.top = Math.min(block.top, at.row);
                    block.bottom = Math.max(block.bottom, at.row);
                    block.left = Math.min(block.left, at.col);
                    block.right = Math.max(block.right, at.col);
                    blocks.set(group, block);
                }
            }
            for (const [group, block] of blocks) {
                for (const [nodeId, at] of moved) {
                    if (inside(nodeId, group)) continue;
                    if (
                        at.row >= block.top &&
                        at.row <= block.bottom &&
                        at.col >= block.left &&
                        at.col <= block.right
                    )
                        return false;
                }
            }
            const names = [...blocks.keys()];
            for (let i = 0; i < names.length; i += 1) {
                for (let j = i + 1; j < names.length; j += 1) {
                    const [a, b] = [names[i], names[j]];
                    if (inside(a, b) || inside(b, a)) continue;
                    const [ra, rb] = [blocks.get(a), blocks.get(b)];
                    if (!(
                        ra.right < rb.left ||
                        rb.right < ra.left ||
                        ra.bottom < rb.top ||
                        rb.bottom < ra.top
                    ))
                        return false;
                }
            }
            return true;
        };
        const straighten = [];
        const suggested = new Set();
        const claimed = new Set();
        // The diagram reads down when more lines run along columns than along rows
        let alongRows = 0;
        let alongCols = 0;
        let changeRow = 0;
        for (const edge of edges) {
            const [from, to] = endsOf(edge).map((id) => cells.get(id));
            if (!from || !to) continue;
            if (from.row === to.row) alongRows += 1;
            else {
                changeRow += 1;
                if (from.col === to.col) alongCols += 1;
            }
        }
        const vertical = alongCols > alongRows || (alongRows === 0 && changeRow > 0);
        // Lines of other nodes that a move would block
        const othersBlocked = (id, taken) =>
            edges.filter((line) => {
                const ends = endsOf(line);
                if (ends.includes(id)) return false;
                const [from, to] = ends.map((end) => cells.get(end));
                return from && to && lineBlocked(from, to, taken, undefined, ends);
            }).length;
        for (const edge of edges) {
            const [a, b] = endsOf(edge);
            if (!cells.has(a) || !cells.has(b) || !bent(cells.get(a), cells.get(b))) continue;
            // Try to move the end with fewer lines first
            const order = [a, b].sort(
                (x, y) => (linesOf.get(x)?.length ?? 0) - (linesOf.get(y)?.length ?? 0),
            );
            for (const id of order) {
                if (suggested.has(id)) continue;
                const own = cells.get(id);
                const mine = linesOf.get(id) ?? [];
                if (mine.length > 2) continue;
                if (own.row === mainRow && mine.length > 1) continue;
                const other = cells.get(partnerOf(edge, id));
                // A partner that fans out evenly to nodes on both sides of it keeps its stack as it is
                const partner = partnerOf(edge, id);
                const stack = (linesOf.get(partner) ?? [])
                    .map((line) => cells.get(partnerOf(line, partner)))
                    .filter(Boolean);
                // Two partners make a fan only when they are all the partner has on that side
                // Next to another line they fit better straight above and below the partner
                const inCol = stack.filter((at) => at.col === own.col).length;
                const sameSide = stack.filter(
                    (at) => Math.sign(at.col - other.col) === Math.sign(own.col - other.col),
                ).length;
                const inRow = stack.filter((at) => at.row === own.row).length;
                const evenCol =
                    !vertical &&
                    (inCol >= 3 || (inCol === 2 && sameSide === 2)) &&
                    stack.some((at) => at.col === own.col && at.row < other.row) &&
                    stack.some((at) => at.col === own.col && at.row > other.row);
                const evenRow =
                    vertical &&
                    inRow >= 2 &&
                    stack.some((at) => at.row === own.row && at.col < other.col) &&
                    stack.some((at) => at.row === own.row && at.col > other.col);
                if (evenCol || evenRow) continue;
                // A node that sits between its two partners is the hub of a small fan
                const partnersAt = mine.map((line) => cells.get(partnerOf(line, id)));
                if (partnersAt.length === 2) {
                    const [p, q] = partnersAt;
                    const sides = (x, y, mid) => (x - mid) * (y - mid) < 0;
                    if (p.row === q.row && sides(p.col, q.col, own.col)) continue;
                    if (p.col === q.col && sides(p.row, q.row, own.row)) continue;
                }
                // In a tree every node keeps its level so it only moves along its row
                const options = vertical
                    ? [{ row: own.row, col: other.col }]
                    : [
                          { row: other.row, col: own.col },
                          { row: own.row, col: other.col },
                      ];
                const bentCount = (at) =>
                    mine.filter((line) => bent(at, cells.get(partnerOf(line, id)))).length;
                const blockedCount = (at, taken) =>
                    mine.filter((line) =>
                        lineBlocked(at, cells.get(partnerOf(line, id)), taken, id, [
                            id,
                            partnerOf(line, id),
                        ]),
                    ).length;
                const before = bentCount(own);
                const blockedBefore = blockedCount(own, rawTaken);
                const othersBefore = othersBlocked(id, rawTaken);
                const pick = options.find((at) => {
                    if (rawTaken.has(`${at.row},${at.col}`) || claimed.has(`${at.row},${at.col}`))
                        return false;
                    // Moving a side part into the main row would break the flow that reads along it
                    if (at.row === mainRow && own.row !== mainRow) return false;
                    const taken = new Map(rawTaken);
                    taken.delete(`${own.row},${own.col}`);
                    taken.set(`${at.row},${at.col}`, id);
                    return (
                        bentCount(at) < before &&
                        blockedCount(at, taken) <= blockedBefore &&
                        othersBlocked(id, taken) <= othersBefore &&
                        groupsStayClean(id, at)
                    );
                });
                if (pick) {
                    suggested.add(id);
                    claimed.add(`${pick.row},${pick.col}`);
                    straighten.push(
                        `move "${id}" to row ${pick.row} col ${pick.col} so ${a} -> ${b} runs straight`,
                    );
                    break;
                }
            }
        }
        // The same label on several lines that leave or enter one node repeats itself along a shared trunk
        const repeated = new Map();
        for (const edge of edges) {
            if (typeof edge.label !== "string" || !edge.label.trim()) continue;
            const [from, to] = endsOf(edge);
            for (const key of [`from "${from}"`, `into "${to}"`]) {
                const name = `${key}|${edge.label.trim().toLowerCase()}`;
                repeated.set(name, (repeated.get(name) ?? 0) + 1);
            }
        }
        for (const [name, total] of repeated) {
            if (total < 2) continue;
            const [key, label] = name.split("|");
            warn(
                `${total} lines ${key} carry the same label "${label}". Lines that share a trunk show it once, so label only one of them or none.`,
            );
        }
        if (straighten.length > 0) {
            warn(
                `${straighten.length} bent ${straighten.length === 1 ? "line" : "lines"} could run straight. ${straighten.slice(0, 4).join("; ")}.`,
            );
        }
        if (far.length > 0) {
            warn(
                `${far.length} of ${edges.length} lines must detour around other nodes (${far.join(", ")}). A line looks clean when it is straight or bends once through empty cells. Move one end so the cells between them are free.`,
            );
        }
    }
}

for (const text of errors) console.log(`ERROR ${text}`);
for (const text of warnings) console.log(`WARN ${text}`);
if (errors.length === 0) {
    console.log(
        `OK ${nodes.length} nodes, ${groups.length} groups, ${edges.length} lines${summary}. ${warnings.length ? "Fix the warnings if you can, they are optional." : "Ready to import."}`,
    );
}
process.exit(errors.length ? 1 : 0);
