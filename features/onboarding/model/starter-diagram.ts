import type { ArkoFileContent } from "@/features/diagram/model/arko-file";
import type { DiagramDocument, DiagramNode } from "@/features/diagram/model/types";
import type { ComponentIconName } from "@/features/diagram/nodes/component/component-icon-names";
import { component, connection, group, inGroup } from "@/features/templates/data/template-helpers";

const NODE_SIZE = 120;
const GAP = 72;
// The same room above and below the layers keeps them in the middle of their group
const GROUP_PADDING = { x: 32, y: 48 };
const GROUP_ID = "starter-application";

const layers: readonly { id: string; title: string; icon: ComponentIconName; grouped?: true }[] = [
    { id: "starter-client", title: "Client", icon: "laptop" },
    { id: "starter-controller", title: "Controller", icon: "route", grouped: true },
    { id: "starter-service", title: "Service", icon: "box", grouped: true },
    { id: "starter-repository", title: "Repository", icon: "layers", grouped: true },
];

// The new node joins the last layer
export const STARTER_LAST_ID = "starter-repository";
export const STARTER_LIBRARY_ITEM = "data-mysql";

// The room for every layer and the node that the tour adds
export const STARTER_FRAME = {
    width: (layers.length + 1) * NODE_SIZE + layers.length * GAP,
    height: NODE_SIZE,
};

type Placed = Pick<DiagramNode, "position" | "width" | "height">;

/** Lines the new node up with the last layer by its place on the canvas. */
export function besideLast(last: Placed, node: Placed) {
    return {
        x: last.position.x + (last.width ?? 0) + GAP,
        y: last.position.y + ((last.height ?? 0) - (node.height ?? 0)) / 2,
    };
}

function createNodes(): DiagramNode[] {
    const step = NODE_SIZE + GAP;
    const first = layers.findIndex((layer) => layer.grouped);
    const count = layers.filter((layer) => layer.grouped).length;
    const origin = { x: first * step - GROUP_PADDING.x, y: -GROUP_PADDING.y };
    const application = group(
        GROUP_ID,
        origin.x,
        origin.y,
        count * step - GAP + GROUP_PADDING.x * 2,
        NODE_SIZE + GROUP_PADDING.y * 2,
        { title: "Application", color: "blue" },
    );
    return [
        { ...application, data: { ...application.data, icon: "server" } },
        ...layers.map(({ id, title, icon, grouped }, index) => {
            const input = { title, icon, layout: "vertical" } as const;
            const x = index * step;
            return grouped
                ? inGroup(GROUP_ID, component(id, x - origin.x, -origin.y, input))
                : component(id, x, 0, input);
        }),
    ];
}

export function createStarterContent(): ArkoFileContent {
    return {
        title: "Getting started",
        viewport: { x: 0, y: 0, zoom: 1 },
        nodes: createNodes(),
        edges: layers.slice(1).map(({ id }, index) => {
            const edge = connection({
                id: `to-${id}`,
                source: layers[index].id,
                target: id,
                sourceHandle: "right",
                targetHandle: "left",
                label: "",
                preset: "default",
            });
            const animation = { ...edge.data!.animation, mode: "dash" as const };
            return { ...edge, data: { ...edge.data!, animation } };
        }),
    };
}

// The tour only runs on an unchanged starter so it never touches the work of the user
export function isUntouchedStarter({ nodes, edges }: Pick<DiagramDocument, "nodes" | "edges">) {
    return (
        nodes.length === layers.length + 1 &&
        nodes.some((node) => node.id === GROUP_ID) &&
        layers.every((layer) => nodes.some((node) => node.id === layer.id)) &&
        edges.length === layers.length - 1
    );
}
