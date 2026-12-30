import type { DiagramNode } from "@/features/diagram/model/types";
import {
    GROUP_BOTTOM_PADDING,
    GROUP_HORIZONTAL_PADDING,
    GROUP_TOP_PADDING,
} from "./group-node.constants";
import { createGroupNode } from "./group-node.factory";

type NodesById = ReadonlyMap<string, DiagramNode>;

function indexNodes(nodes: readonly DiagramNode[]): NodesById {
    return new Map(nodes.map((node) => [node.id, node]));
}

function getWidth(node: DiagramNode) {
    return node.width ?? node.measured?.width;
}

function getHeight(node: DiagramNode) {
    return node.height ?? node.measured?.height;
}

export function collectDescendantIds(nodes: readonly DiagramNode[], nodeIds: Iterable<string>) {
    const collected = new Set(nodeIds);
    let changed = true;

    while (changed) {
        changed = false;
        for (const node of nodes) {
            if (node.parentId && collected.has(node.parentId) && !collected.has(node.id)) {
                collected.add(node.id);
                changed = true;
            }
        }
    }

    return collected;
}

export function getAbsolutePosition(node: DiagramNode, nodesById: NodesById) {
    const position = { ...node.position };
    let parentId = node.parentId;

    while (parentId) {
        const parent = nodesById.get(parentId);
        if (!parent) break;
        position.x += parent.position.x;
        position.y += parent.position.y;
        parentId = parent.parentId;
    }

    return position;
}

function getAncestorIds(node: DiagramNode, nodesById: NodesById) {
    const ancestors: string[] = [];
    let parentId = node.parentId;
    while (parentId) {
        ancestors.push(parentId);
        parentId = nodesById.get(parentId)?.parentId;
    }
    return ancestors;
}

/**
 * The selected nodes that are not nested inside another selected node, i.e. what the user
 * perceives as "the selection". Selecting a group together with its children counts as the group.
 */
export function getSelectionRoots(nodes: readonly DiagramNode[], selectedNodeIds: string[]) {
    const selectedIds = new Set(selectedNodeIds);
    const nodesById = indexNodes(nodes);
    return nodes.filter(
        (node) =>
            selectedIds.has(node.id) &&
            !getAncestorIds(node, nodesById).some((id) => selectedIds.has(id)),
    );
}

/**
 * Nodes can be grouped even when they live in different groups: the new group is created in the
 * lowest group that contains all of them (or at the top level), like Figma.
 */
export function getGroupableSelection(nodes: readonly DiagramNode[], selectedNodeIds: string[]) {
    const roots = getSelectionRoots(nodes, selectedNodeIds);
    if (roots.length < 2) return null;
    if (roots.some((node) => !getWidth(node) || !getHeight(node))) return null;

    const nodesById = indexNodes(nodes);
    const [first, ...rest] = roots.map((node) => getAncestorIds(node, nodesById));
    const parentId = first?.find((id) => rest.every((ancestors) => ancestors.includes(id)));

    return { roots, parentId };
}

export function getGroupBounds(nodes: readonly DiagramNode[], nodesById: NodesById) {
    const rects = nodes.map((node) => {
        const position = getAbsolutePosition(node, nodesById);
        return {
            left: position.x,
            top: position.y,
            right: position.x + getWidth(node)!,
            bottom: position.y + getHeight(node)!,
        };
    });
    const left = Math.min(...rects.map((rect) => rect.left));
    const top = Math.min(...rects.map((rect) => rect.top));
    const right = Math.max(...rects.map((rect) => rect.right));
    const bottom = Math.max(...rects.map((rect) => rect.bottom));

    return {
        position: { x: left - GROUP_HORIZONTAL_PADDING, y: top - GROUP_TOP_PADDING },
        width: right - left + GROUP_HORIZONTAL_PADDING * 2,
        height: bottom - top + GROUP_TOP_PADDING + GROUP_BOTTOM_PADDING,
    };
}

export function groupNodes(nodes: readonly DiagramNode[], selectedNodeIds: string[]) {
    const selection = getGroupableSelection(nodes, selectedNodeIds);
    if (!selection) return null;

    const nodesById = indexNodes(nodes);
    const bounds = getGroupBounds(selection.roots, nodesById);
    const parent = selection.parentId ? nodesById.get(selection.parentId) : undefined;
    const parentOrigin = parent ? getAbsolutePosition(parent, nodesById) : { x: 0, y: 0 };
    const group = createGroupNode({
        position: {
            x: bounds.position.x - parentOrigin.x,
            y: bounds.position.y - parentOrigin.y,
        },
        width: bounds.width,
        height: bounds.height,
        parentId: selection.parentId,
    });
    const rootIds = new Set(selection.roots.map((node) => node.id));
    const firstRootIndex = Math.min(
        ...selection.roots.map((node) => nodes.findIndex(({ id }) => id === node.id)),
    );
    const nextNodes = nodes.map((node) => {
        if (!rootIds.has(node.id)) return node;
        const absolute = getAbsolutePosition(node, nodesById);
        return {
            ...node,
            parentId: group.id,
            position: { x: absolute.x - bounds.position.x, y: absolute.y - bounds.position.y },
        };
    });
    nextNodes.splice(firstRootIndex, 0, group);

    return { nodes: nextNodes, groupId: group.id };
}

/** Dissolves the given groups; their children move up one level, keeping their place on canvas. */
export function ungroupNodes(nodes: readonly DiagramNode[], groupIds: string[]) {
    const dissolved = new Map(
        nodes.flatMap((node) =>
            node.type === "group" && groupIds.includes(node.id) ? [[node.id, node] as const] : [],
        ),
    );
    if (dissolved.size === 0) return null;

    const releasedIds: string[] = [];
    const nextNodes = nodes.flatMap((node) => {
        if (dissolved.has(node.id)) return [];
        const group = node.parentId ? dissolved.get(node.parentId) : undefined;
        if (!group) return [node];

        releasedIds.push(node.id);
        const released = {
            ...node,
            position: {
                x: node.position.x + group.position.x,
                y: node.position.y + group.position.y,
            },
            parentId: group.parentId,
        };
        return [released];
    });

    return { nodes: nextNodes, releasedIds };
}

/**
 * Keeps every group snug around its children with the standard padding. Groups grow and shrink as
 * children move, nested groups are fitted before their parents, and groups left empty disappear.
 */
export function fitGroupsToChildren(nodes: readonly DiagramNode[]): DiagramNode[] {
    if (!nodes.some((node) => node.type === "group")) return nodes as DiagramNode[];

    const byId = new Map(nodes.map((node) => [node.id, node]));
    const depth = (node: DiagramNode) => getAncestorIds(node, byId).length;
    const groups = nodes
        .filter((node) => node.type === "group")
        .sort((a, b) => depth(b) - depth(a));
    const removed = new Set<string>();
    let changed = false;

    for (const { id } of groups) {
        const group = byId.get(id)!;
        const children = [...byId.values()].filter(
            (node) => node.parentId === id && !removed.has(node.id),
        );
        if (children.length === 0) {
            if (group.type === "group" && group.data.frame) continue;
            removed.add(id);
            changed = true;
            continue;
        }
        if (children.some((child) => !getWidth(child) || !getHeight(child))) continue;

        const left = Math.min(...children.map((child) => child.position.x));
        const top = Math.min(...children.map((child) => child.position.y));
        const right = Math.max(...children.map((child) => child.position.x + getWidth(child)!));
        const bottom = Math.max(...children.map((child) => child.position.y + getHeight(child)!));
        let minX = left - GROUP_HORIZONTAL_PADDING;
        let minY = top - GROUP_TOP_PADDING;
        let maxX = right + GROUP_HORIZONTAL_PADDING;
        let maxY = bottom + GROUP_BOTTOM_PADDING;
        if (group.type === "group" && group.data.fixedSize) {
            // A hand-sized group never shrinks below its own box, it only grows to fit.
            minX = Math.min(minX, 0);
            minY = Math.min(minY, 0);
            maxX = Math.max(maxX, getWidth(group) ?? 0);
            maxY = Math.max(maxY, getHeight(group) ?? 0);
        }
        const dx = minX;
        const dy = minY;
        const width = maxX - minX;
        const height = maxY - minY;
        if (dx === 0 && dy === 0 && width === group.width && height === group.height) continue;

        changed = true;
        byId.set(id, {
            ...group,
            position: { x: group.position.x + dx, y: group.position.y + dy },
            width,
            height,
        });
        if (dx !== 0 || dy !== 0) {
            for (const child of children) {
                byId.set(child.id, {
                    ...child,
                    position: { x: child.position.x - dx, y: child.position.y - dy },
                });
            }
        }
    }

    if (!changed) return nodes as DiagramNode[];
    return nodes.filter((node) => !removed.has(node.id)).map((node) => byId.get(node.id)!);
}

export type FlowRect = { x: number; y: number; width: number; height: number };

/**
 * After a marquee selection, a group counts as selected only when the marquee fully encloses it.
 * Otherwise the user was selecting things inside (or next to) it. Returns the ids to drop.
 */
export function getGroupsNotEnclosedBy(
    nodes: readonly DiagramNode[],
    selectedNodeIds: string[],
    marquee: FlowRect,
) {
    const selectedIds = new Set(selectedNodeIds);
    const nodesById = indexNodes(nodes);
    return nodes.flatMap((node) => {
        if (node.type !== "group" || !selectedIds.has(node.id)) return [];

        const position = getAbsolutePosition(node, nodesById);
        const enclosed =
            position.x >= marquee.x &&
            position.y >= marquee.y &&
            position.x + (getWidth(node) ?? 0) <= marquee.x + marquee.width &&
            position.y + (getHeight(node) ?? 0) <= marquee.y + marquee.height;
        return enclosed ? [] : [node.id];
    });
}
