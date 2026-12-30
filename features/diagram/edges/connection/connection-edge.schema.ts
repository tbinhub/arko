import { foreignKeySchema } from "../../nodes/erd/constraints";
import { z } from "zod";
import {
    isComponentIconName,
    type ComponentIconName,
} from "@/features/diagram/nodes/component/component-icon-names";
import {
    CONNECTION_ANIMATION_TEXT_MAX_LENGTH,
    CONNECTION_BEND_POINT_LIMIT,
    CONNECTION_LABEL_MAX_LENGTH,
    CONNECTION_METADATA_MAX_LENGTH,
} from "./connection-edge.constants";
import {
    connectionAnimationModes,
    connectionAnimationSpeeds,
    connectionColorPresets,
    connectionLineStyles,
    connectionLineWidths,
    connectionMarkers,
    multiplicities,
    connectionShapes,
    type ConnectionColorValue,
} from "./connection-edge.types";

const colorSchema = z.custom<ConnectionColorValue>(
    (value) =>
        value === null ||
        (typeof value === "string" && /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(value)),
    "Expected a six or eight-digit hex color",
);

// A removed icon must not reset the whole line it rides on
const iconSchema = z.preprocess(
    (value) => (typeof value === "string" && value.startsWith("azure:") ? "box" : value),
    z.custom<ComponentIconName>(
        (value) => typeof value === "string" && isComponentIconName(value),
        "Unsupported animation icon",
    ),
);

export const connectionEdgeDataSchema = z.object({
    foreignKey: foreignKeySchema.optional(),
    label: z.string().trim().max(CONNECTION_LABEL_MAX_LENGTH),
    metadata: z.string().trim().max(CONNECTION_METADATA_MAX_LENGTH),
    preset: z.enum(connectionColorPresets),
    labelColor: colorSchema,
    line: z.object({
        startMultiplicity: z.enum(multiplicities).optional(),
        endMultiplicity: z.enum(multiplicities).optional(),
        shape: z.enum(connectionShapes),
        color: colorSchema,
        width: z.union([
            z.literal(connectionLineWidths[0]),
            z.literal(connectionLineWidths[1]),
            z.literal(connectionLineWidths[2]),
        ]),
        style: z.enum(connectionLineStyles),
        startMarker: z.enum(connectionMarkers),
        endMarker: z.enum(connectionMarkers),
        bendPoints: z
            .array(z.object({ x: z.number().finite(), y: z.number().finite() }))
            .max(CONNECTION_BEND_POINT_LIMIT),
    }),
    animation: z.object({
        enabled: z.boolean(),
        mode: z.enum(connectionAnimationModes),
        icon: iconSchema,
        text: z.string().trim().max(CONNECTION_ANIMATION_TEXT_MAX_LENGTH),
        speed: z.enum(connectionAnimationSpeeds),
        color: colorSchema,
        backgroundColor: colorSchema,
    }),
});
