import type { ConnectionEdgeData } from "./connection-edge.types";

export const CONNECTION_EDGE_TYPE = "connection" as const;

export const CONNECTION_LABEL_MAX_LENGTH = 80;
export const CONNECTION_METADATA_MAX_LENGTH = 240;
export const CONNECTION_ANIMATION_TEXT_MAX_LENGTH = 24;
export const CONNECTION_BEND_POINT_LIMIT = 12;

export const DEFAULT_CONNECTION_EDGE_DATA: Readonly<ConnectionEdgeData> = {
    label: "",
    metadata: "",
    preset: "default",
    labelColor: null,
    line: {
        shape: "bezier",
        color: null,
        width: 2,
        style: "solid",
        startMarker: "none",
        endMarker: "arrow-closed",
        bendPoints: [],
    },
    animation: {
        enabled: false,
        mode: "dash",
        icon: "box",
        text: "DATA",
        speed: "normal",
        color: null,
        backgroundColor: null,
    },
};
