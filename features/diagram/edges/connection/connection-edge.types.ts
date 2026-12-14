import type { ForeignKey } from "../../nodes/erd/constraints";
import type { Edge } from "@xyflow/react";
import type { ComponentIconName } from "@/features/diagram/nodes/component/component-node-icons";

export const connectionColorPresets = [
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
] as const;
export const connectionShapes = ["straight", "smooth-step", "bezier"] as const;
export const connectionLineWidths = [1, 2, 3] as const;
export const connectionLineStyles = ["solid", "dashed", "dotted"] as const;
export const connectionMarkers = [
    "none",
    "arrow",
    "arrow-closed",
    "circle",
    "diamond",
    "triangle-open",
    "diamond-open",
    "crow-one",
    "crow-zero-one",
    "crow-many",
    "crow-zero-many",
] as const;
export const connectionMarkerLabels: Record<(typeof connectionMarkers)[number], string> = {
    none: "None",
    arrow: "Arrow",
    "arrow-closed": "Arrow closed",
    circle: "Circle",
    diamond: "Diamond",
    "triangle-open": "Triangle open",
    "diamond-open": "Diamond open",
    "crow-one": "One and only one",
    "crow-zero-one": "Zero or one",
    "crow-many": "One or many",
    "crow-zero-many": "Zero or many",
};
export const multiplicities = ["1", "0..1", "*", "0..*", "1..*"] as const;
export const connectionAnimationModes = ["icon", "text", "dash"] as const;
export const connectionAnimationSpeeds = ["slow", "normal", "fast"] as const;

export type ConnectionColorPreset = (typeof connectionColorPresets)[number];
export type ConnectionShape = (typeof connectionShapes)[number];
export type ConnectionLineWidth = (typeof connectionLineWidths)[number];
export type ConnectionLineStyle = (typeof connectionLineStyles)[number];
export type ConnectionMarker = (typeof connectionMarkers)[number];
export type ConnectionAnimationMode = (typeof connectionAnimationModes)[number];
export type ConnectionAnimationSpeed = (typeof connectionAnimationSpeeds)[number];
export type ConnectionColorValue = `#${string}` | null;

export type ConnectionBendPoint = {
    x: number;
    y: number;
};

export type ConnectionEdgeData = {
    foreignKey?: ForeignKey;
    label: string;
    metadata: string;
    preset: ConnectionColorPreset;
    labelColor: ConnectionColorValue;
    line: {
        startMultiplicity?: (typeof multiplicities)[number];
        endMultiplicity?: (typeof multiplicities)[number];
        shape: ConnectionShape;
        color: ConnectionColorValue;
        width: ConnectionLineWidth;
        style: ConnectionLineStyle;
        startMarker: ConnectionMarker;
        endMarker: ConnectionMarker;
        bendPoints: ConnectionBendPoint[];
    };
    animation: {
        enabled: boolean;
        mode: ConnectionAnimationMode;
        icon: ComponentIconName;
        text: string;
        speed: ConnectionAnimationSpeed;
        color: ConnectionColorValue;
        backgroundColor: ConnectionColorValue;
    };
};

export type ConnectionEdge = Edge<ConnectionEdgeData, "connection"> & {
    type: "connection";
    data: ConnectionEdgeData;
};
