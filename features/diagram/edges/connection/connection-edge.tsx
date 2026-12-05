"use client";

import {
    BaseEdge,
    EdgeText,
    getBezierPath,
    getSmoothStepPath,
    getStraightPath,
    type EdgeProps,
} from "@xyflow/react";
import { createElement } from "react";
import { useReducedMotion } from "motion/react";
import { getComponentIcon } from "@/features/diagram/nodes/component/component-node-icons";
import { connectionPresetColorValues } from "./connection-edge-appearance";
import type {
    ConnectionAnimationSpeed,
    ConnectionEdge,
    ConnectionMarker,
    ConnectionShape,
} from "./connection-edge.types";

const animationDuration: Record<ConnectionAnimationSpeed, number> = {
    slow: 7,
    normal: 4.5,
    fast: 2.5,
};

function getConnectionPath(
    shape: ConnectionShape,
    props: Pick<
        EdgeProps<ConnectionEdge>,
        "sourceX" | "sourceY" | "sourcePosition" | "targetX" | "targetY" | "targetPosition"
    >,
) {
    if (shape === "straight") return getStraightPath(props);
    if (shape === "bezier") return getBezierPath({ ...props, curvature: 0.25 });
    return getSmoothStepPath({ ...props, borderRadius: 14, offset: 24 });
}

function EdgeMarkerDefinition({
    id,
    marker,
    color,
}: {
    id: string;
    marker: ConnectionMarker;
    color: string;
}) {
    if (marker === "none") return null;

    return (
        <marker
            id={id}
            viewBox="0 0 12 12"
            markerWidth="11"
            markerHeight="11"
            refX="11"
            refY="6"
            orient="auto-start-reverse"
            markerUnits="userSpaceOnUse"
        >
            {marker === "arrow" ? (
                <path
                    d="M2 2 L10 6 L2 10"
                    fill="none"
                    stroke={color}
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            ) : null}
            {marker === "arrow-closed" ? (
                <path d="M1.5 1.5 L10.5 6 L1.5 10.5 Z" fill={color} />
            ) : null}
            {marker === "circle" ? <circle cx="6" cy="6" r="3.5" fill={color} /> : null}
            {marker === "diamond" ? <path d="M6 1 L11 6 L6 11 L1 6 Z" fill={color} /> : null}
        </marker>
    );
}

export function ConnectionEdgeComponent({
    id,
    data,
    selected,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
}: EdgeProps<ConnectionEdge>) {
    const reduceMotion = useReducedMotion();
    const preset = connectionPresetColorValues[data.preset];
    const lineColor = data.line.color ?? preset.lineColor;
    const labelColor = data.labelColor ?? preset.labelColor;
    const carrierColor = data.animation.color ?? preset.animationColor;
    const carrierBackground = data.animation.backgroundColor ?? preset.animationBackgroundColor;
    const [path, labelX, labelY] = getConnectionPath(data.line.shape, {
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
    });
    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "-");
    const startMarkerId = `connection-${safeId}-start`;
    const endMarkerId = `connection-${safeId}-end`;
    const dashArray =
        data.line.style === "dashed" ? "9 7" : data.line.style === "dotted" ? "2 6" : undefined;
    const animationIcon = getComponentIcon(data.animation.icon);
    const animationText = data.animation.text || "DATA";
    const textCarrierWidth = Math.min(144, Math.max(38, animationText.length * 7 + 18));

    return (
        <>
            <defs>
                <EdgeMarkerDefinition
                    id={startMarkerId}
                    marker={data.line.startMarker}
                    color={lineColor}
                />
                <EdgeMarkerDefinition
                    id={endMarkerId}
                    marker={data.line.endMarker}
                    color={lineColor}
                />
            </defs>
            {selected ? (
                <path
                    d={path}
                    fill="none"
                    stroke="var(--primary)"
                    strokeWidth={data.line.width + 6}
                    strokeLinecap="round"
                    opacity="0.18"
                    pointerEvents="none"
                />
            ) : null}
            <BaseEdge
                id={id}
                path={path}
                markerStart={
                    data.line.startMarker === "none" ? undefined : `url(#${startMarkerId})`
                }
                markerEnd={data.line.endMarker === "none" ? undefined : `url(#${endMarkerId})`}
                interactionWidth={24}
                style={{
                    stroke: lineColor,
                    strokeWidth: data.line.width,
                    strokeDasharray: dashArray,
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                }}
            />
            {data.animation.enabled && !reduceMotion ? (
                <g pointerEvents="none">
                    {data.animation.mode === "icon" ? (
                        <>
                            <circle
                                r="13"
                                fill={carrierBackground}
                                stroke={lineColor}
                                strokeWidth="1"
                            />
                            {createElement(animationIcon, {
                                x: -8,
                                y: -8,
                                width: 16,
                                height: 16,
                                color: carrierColor,
                                strokeWidth: 1.8,
                            })}
                        </>
                    ) : (
                        <>
                            <rect
                                x={-textCarrierWidth / 2}
                                y="-12"
                                width={textCarrierWidth}
                                height="24"
                                rx="6"
                                fill={carrierBackground}
                                stroke={lineColor}
                                strokeWidth="1"
                            />
                            <text
                                x="0"
                                y="0"
                                fill={carrierColor}
                                fontSize="11"
                                fontWeight="600"
                                textAnchor="middle"
                                dominantBaseline="central"
                            >
                                {animationText}
                            </text>
                        </>
                    )}
                    <animateMotion
                        path={path}
                        dur={`${animationDuration[data.animation.speed]}s`}
                        repeatCount="indefinite"
                        rotate={data.animation.mode === "icon" ? "auto" : "0"}
                    />
                </g>
            ) : null}
            {data.label ? (
                <EdgeText
                    x={labelX}
                    y={labelY}
                    label={data.label}
                    labelStyle={{ fill: labelColor, fontSize: 12, fontWeight: 600 }}
                    labelShowBg={false}
                />
            ) : null}
        </>
    );
}
