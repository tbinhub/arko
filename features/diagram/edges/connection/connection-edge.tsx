"use client";

import {
    BaseEdge,
    EdgeLabelRenderer,
    EdgeToolbar,
    getBezierPath,
    getStraightPath,
    Position,
    useReactFlow,
    useViewport,
    type EdgeProps,
} from "@xyflow/react";
import {
    createElement,
    memo,
    type CSSProperties,
    useEffect,
    useRef,
    useState,
    type KeyboardEvent as ReactKeyboardEvent,
    type PointerEvent as ReactPointerEvent,
} from "react";
import { useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { isBrandedComponentIconName } from "@/features/diagram/nodes/component/component-icon-names";
import { getComponentIcon } from "@/features/diagram/nodes/component/component-node-icons";
import { ConnectionToolbar } from "@/features/diagram/components/floating-toolbar";
import { useDiagramStore } from "@/features/diagram/store/diagram-store-provider";
import { connectionPresetColorValues } from "./connection-edge-appearance";
import { CROW_FOOT_HEIGHT, CROW_FOOT_WIDTH, CrowFootShape, isCrowFootMarker } from "./crow-foot";
import {
    LABEL_FONT_SIZE,
    LABEL_FONT_WEIGHT,
    measureLabel,
    placeLabelAlongPath,
    placeLabelOnRoute,
    samplePath,
} from "./connection-label-placement";
import {
    CONNECTION_BEND_POINT_LIMIT,
    CONNECTION_LABEL_MAX_LENGTH,
} from "./connection-edge.constants";
import {
    getSmoothStepRoute,
    moveSmoothStepSegment,
    type SmoothStepSegment,
} from "./smooth-step-route";
import { selfLoop } from "./self-loop";
import type {
    ConnectionBendPoint,
    ConnectionAnimationSpeed,
    ConnectionEdge,
    ConnectionMarker,
    ConnectionShape,
} from "./connection-edge.types";

// One dash cycle, so the line flows at about the same pace as the icon or text carrier.
const dashFlowDuration: Record<ConnectionAnimationSpeed, number> = {
    slow: 1.6,
    normal: 0.9,
    fast: 0.45,
};

const animationDuration: Record<ConnectionAnimationSpeed, number> = {
    slow: 7,
    normal: 4.5,
    fast: 2.5,
};

const handleDirection = {
    [Position.Left]: { x: -1, y: 0 },
    [Position.Right]: { x: 1, y: 0 },
    [Position.Top]: { x: 0, y: -1 },
    [Position.Bottom]: { x: 0, y: 1 },
} as const;

function getConnectionPath(
    shape: ConnectionShape,
    props: Pick<
        EdgeProps<ConnectionEdge>,
        "sourceX" | "sourceY" | "sourcePosition" | "targetX" | "targetY" | "targetPosition"
    >,
    straightEnds: { start: number; end: number },
): [string, number, number] {
    if (shape === "straight") {
        const [path, labelX, labelY] = getStraightPath(props);
        return [path, labelX, labelY];
    }
    // A crow's foot is straight, so the curve stops short of the table and a straight stub as
    // long as the symbol carries the line in. Otherwise the bars would sit across the bend.
    // A head also gets a straight stub so the line enters it along its middle
    const stub = (x: number, y: number, position: Position, length: number) => {
        const direction = handleDirection[position];
        return length > 0 ? { x: x + direction.x * length, y: y + direction.y * length } : { x, y };
    };
    const start = stub(props.sourceX, props.sourceY, props.sourcePosition, straightEnds.start);
    const end = stub(props.targetX, props.targetY, props.targetPosition, straightEnds.end);
    const [curve, labelX, labelY] = getBezierPath({
        ...props,
        sourceX: start.x,
        sourceY: start.y,
        targetX: end.x,
        targetY: end.y,
        curvature: 0.25,
    });
    const path =
        (straightEnds.start > 0 ? `M${props.sourceX},${props.sourceY} L${curve.slice(1)}` : curve) +
        (straightEnds.end > 0 ? ` L${props.targetX},${props.targetY}` : "");
    return [path, labelX, labelY];
}

// Straight run the line keeps next to a head so it meets the head head on
function leadLength(marker: ConnectionMarker, width: number) {
    if (marker === "none") return 0;
    if (isCrowFootMarker(marker)) return CROW_FOOT_WIDTH;
    return Math.round(headSizeOf(width) * 0.85) + 4;
}

function headSizeOf(width: number) {
    return 12 + width * 1.5;
}

function EdgeMarkerDefinition({
    id,
    marker,
    color,
    width,
}: {
    id: string;
    marker: ConnectionMarker;
    color: string;
    width: number;
}) {
    if (marker === "none") return null;
    if (isCrowFootMarker(marker)) {
        // The prongs touch the table edge, where the line ends.
        return (
            <marker
                id={id}
                viewBox={`0 0 ${CROW_FOOT_WIDTH} ${CROW_FOOT_HEIGHT}`}
                markerWidth={CROW_FOOT_WIDTH}
                markerHeight={CROW_FOOT_HEIGHT}
                refX={CROW_FOOT_WIDTH}
                refY={CROW_FOOT_HEIGHT / 2}
                orient="auto-start-reverse"
                markerUnits="userSpaceOnUse"
            >
                <CrowFootShape marker={marker} color={color} />
            </marker>
        );
    }
    const refX =
        marker === "arrow" ? 9 : marker === "arrow-closed" ? 10.5 : marker === "circle" ? 9.5 : 10;
    // A head grows a little with its line so a thick line keeps a firm head
    const headSize = headSizeOf(width);

    return (
        <marker
            id={id}
            viewBox="0 0 12 12"
            markerWidth={headSize}
            markerHeight={headSize}
            refX={refX}
            refY="6"
            orient="auto-start-reverse"
            markerUnits="userSpaceOnUse"
        >
            {marker === "arrow" ? (
                <path
                    d="M2 2 L10 6 L2 10"
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            ) : null}
            {marker === "arrow-closed" ? (
                <path
                    d="M1.8 1 L10.4 6 L1.8 11 L3.6 6 Z"
                    fill={color}
                    stroke={color}
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                />
            ) : null}
            {marker === "circle" ? <circle cx="6" cy="6" r="3.5" fill={color} /> : null}
            {marker === "diamond" ? <path d="M6 1 L11 6 L6 11 L1 6 Z" fill={color} /> : null}
            {marker === "triangle-open" && (
                <path
                    d="M1 1L11 6L1 11Z"
                    fill="var(--background)"
                    stroke={color}
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                />
            )}
            {marker === "diamond-open" && (
                <path
                    d="M6 1L11 6L6 11L1 6Z"
                    fill="var(--background)"
                    stroke={color}
                    strokeWidth="1.4"
                />
            )}
        </marker>
    );
}

// Only the handles of a chosen line keep their size on screen
// They follow the zoom on their own so the other lines stay still while the canvas moves
function SegmentHandles({
    segments,
    color,
    onMoveStart,
    onNudge,
}: {
    segments: readonly SmoothStepSegment[];
    color: string;
    onMoveStart: (event: ReactPointerEvent<SVGGElement>, segmentIndex: number) => void;
    onNudge: (event: ReactKeyboardEvent<SVGGElement>, segment: SmoothStepSegment) => void;
}) {
    const { zoom } = useViewport();

    return segments.map((segment, index) => (
        <g
            key={`${segment.index}-${segment.orientation}`}
            transform={`translate(${segment.center.x} ${segment.center.y})`}
            role="slider"
            tabIndex={0}
            aria-label={`Move connection segment ${index + 1}`}
            aria-orientation={segment.orientation === "horizontal" ? "vertical" : "horizontal"}
            aria-valuenow={
                segment.orientation === "horizontal" ? segment.center.y : segment.center.x
            }
            className={`nodrag nopan outline-none ${
                segment.orientation === "horizontal" ? "cursor-ns-resize" : "cursor-ew-resize"
            }`}
            pointerEvents="all"
            data-edge-segment-handle={segment.index}
            onPointerDown={(event) => onMoveStart(event, segment.index)}
            onKeyDown={(event) => onNudge(event, segment)}
        >
            <circle
                r={7 / zoom}
                fill="var(--background)"
                stroke={color}
                strokeWidth={2 / zoom}
                className="transition-colors hover:fill-muted"
                pointerEvents="all"
            />
            <circle r={2.5 / zoom} fill={color} pointerEvents="none" />
        </g>
    ));
}

export const ConnectionEdgeComponent = memo(function ConnectionEdgeComponent({
    source,
    target,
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
    const { resolvedTheme } = useTheme();
    const updateConnection = useDiagramStore((state) => state.updateConnectionEdge);
    const soleEdgeSelection = useDiagramStore(
        (state) => state.selectedEdgeIds.length === 1 && state.selectedNodeIds.length === 0,
    );
    const selectConnection = useDiagramStore((state) => state.selectConnectionEdge);
    const { getInternalNode, screenToFlowPosition } = useReactFlow();
    const [editingLabel, setEditingLabel] = useState(false);
    const [draftBendPoints, setDraftBendPoints] = useState(data.line.bendPoints);
    const draftBendPointsRef = useRef(data.line.bendPoints);
    const dragRef = useRef<{
        segmentIndex: number;
        points: { x: number; y: number }[];
        moved: boolean;
    } | null>(null);
    const stopDraggingRef = useRef<(() => void) | null>(null);
    const preset = connectionPresetColorValues[data.preset];
    // The plain preset is a dark line on a light canvas and a light line on a dark one
    const plainLineColor = resolvedTheme === "dark" ? "#a1a1aa" : preset.lineColor;
    const lineColor =
        data.line.color ?? (data.preset === "default" ? plainLineColor : preset.lineColor);
    // Preset label colors are dark shades for a light canvas; in dark mode they switch to a light
    // text color (or the brighter line shade). A color the user picked is used as it is.
    const labelColorClassName = data.labelColor
        ? undefined
        : "fill-(--label-light) dark:fill-(--label-dark)";
    const labelColorStyle = (
        data.labelColor
            ? { fill: data.labelColor }
            : {
                  "--label-light": preset.labelColor,
                  "--label-dark": data.preset === "default" ? "#fafafa" : preset.lineColor,
              }
    ) as CSSProperties;
    const carrierColor = data.animation.color ?? preset.animationColor;
    const carrierBackground = data.animation.backgroundColor ?? preset.animationBackgroundColor;
    const endpoints = {
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
    };
    const smoothStepRoute = getSmoothStepRoute(endpoints, draftBendPoints);
    const self = source === target ? getInternalNode(source) : undefined;
    const [path, labelX, labelY] = self
        ? selfLoop(
              {
                  ...self.internals.positionAbsolute,
                  width: self.measured.width ?? self.width ?? 0,
                  height: self.measured.height ?? self.height ?? 0,
              },
              sourcePosition,
              targetPosition,
              sourceX,
              sourceY,
              targetX,
              targetY,
          )
        : data.line.shape === "smooth-step"
          ? [smoothStepRoute.path, smoothStepRoute.labelX, smoothStepRoute.labelY]
          : getConnectionPath(data.line.shape, endpoints, {
                start: leadLength(data.line.startMarker, data.line.width),
                end: leadLength(data.line.endMarker, data.line.width),
            });
    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "-");
    const startMarkerId = `connection-${safeId}-start`;
    const endMarkerId = `connection-${safeId}-end`;
    // "Dash only" animates the line itself: a dashed line whose dashes flow toward the target.
    const flowingDashes = data.animation.enabled && data.animation.mode === "dash" && !reduceMotion;
    const dashArray = flowingDashes
        ? undefined
        : data.line.style === "dashed"
          ? "9 7"
          : data.line.style === "dotted"
            ? "2 6"
            : undefined;
    // The label sits on the line and runs along it, like AvyDraw. Stepped routes only ever have
    // horizontal and vertical runs, so their label stands on the vertical run (flat only when there is none).
    const labelWidth = data.label
        ? measureLabel(data.label, LABEL_FONT_SIZE, LABEL_FONT_WEIGHT).width
        : 0;
    const labelPlacement = !data.label
        ? { center: { x: labelX, y: labelY }, angle: 0 }
        : !self && data.line.shape === "smooth-step"
          ? placeLabelOnRoute(smoothStepRoute.points)
          : placeLabelAlongPath(samplePath(path), labelWidth);
    const labelCenter = labelPlacement.center;
    const animationIcon = getComponentIcon(data.animation.icon);
    const brandedCarrier = isBrandedComponentIconName(data.animation.icon);
    const animationText = data.animation.text || "DATA";
    const textCarrierWidth = Math.min(144, Math.max(38, animationText.length * 7 + 18));

    useEffect(() => {
        if (dragRef.current) return;
        draftBendPointsRef.current = data.line.bendPoints;
        setDraftBendPoints(data.line.bendPoints);
    }, [data.line.bendPoints]);

    useEffect(() => () => stopDraggingRef.current?.(), []);

    function replaceDraftBendPoints(points: ConnectionBendPoint[]) {
        draftBendPointsRef.current = points;
        setDraftBendPoints(points);
    }

    function commitRoute(points: { x: number; y: number }[]) {
        const bendPoints = points.slice(1, -1).slice(0, CONNECTION_BEND_POINT_LIMIT);
        replaceDraftBendPoints(bendPoints);
        updateConnection(id, {
            ...data,
            line: { ...data.line, bendPoints },
        });
    }

    function nudgeSegment(event: ReactKeyboardEvent<SVGGElement>, segment: SmoothStepSegment) {
        const step = event.shiftKey ? 10 : 2;
        const delta =
            segment.orientation === "horizontal"
                ? event.key === "ArrowUp"
                    ? { x: 0, y: -step }
                    : event.key === "ArrowDown"
                      ? { x: 0, y: step }
                      : null
                : event.key === "ArrowLeft"
                  ? { x: -step, y: 0 }
                  : event.key === "ArrowRight"
                    ? { x: step, y: 0 }
                    : null;
        if (!delta) return;
        event.preventDefault();
        event.stopPropagation();
        commitRoute(
            moveSmoothStepSegment(
                smoothStepRoute.points,
                segment.index,
                {
                    x: segment.center.x + delta.x,
                    y: segment.center.y + delta.y,
                },
                endpoints,
            ),
        );
    }

    function startMovingSegment(event: ReactPointerEvent<SVGGElement>, segmentIndex: number) {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        stopDraggingRef.current?.();
        dragRef.current = {
            segmentIndex,
            points: smoothStepRoute.points,
            moved: false,
        };

        const handleMove = (pointerEvent: PointerEvent) => {
            const drag = dragRef.current;
            if (!drag) return;
            pointerEvent.preventDefault();
            const position = screenToFlowPosition(
                { x: pointerEvent.clientX, y: pointerEvent.clientY },
                { snapToGrid: false },
            );
            const nextRoute = moveSmoothStepSegment(
                drag.points,
                drag.segmentIndex,
                position,
                endpoints,
            );
            const nextBendPoints = nextRoute.slice(1, -1).slice(0, CONNECTION_BEND_POINT_LIMIT);
            drag.moved = true;
            replaceDraftBendPoints(nextBendPoints);
        };
        const stop = () => {
            window.removeEventListener("pointermove", handleMove);
            window.removeEventListener("pointerup", handleUp, true);
            window.removeEventListener("pointercancel", handleUp, true);
            stopDraggingRef.current = null;
        };
        const handleUp = (pointerEvent: PointerEvent) => {
            pointerEvent.preventDefault();
            pointerEvent.stopPropagation();
            const drag = dragRef.current;
            stop();
            dragRef.current = null;
            if (!drag?.moved) return;
            updateConnection(id, {
                ...data,
                line: { ...data.line, bendPoints: draftBendPointsRef.current },
            });
            requestAnimationFrame(() => selectConnection(id));
        };

        window.addEventListener("pointermove", handleMove, { passive: false });
        window.addEventListener("pointerup", handleUp, { capture: true, passive: false });
        window.addEventListener("pointercancel", handleUp, { capture: true, passive: false });
        stopDraggingRef.current = stop;
    }

    function startEditingLabel(event: { stopPropagation: () => void }) {
        event.stopPropagation();
        selectConnection(id);
        setEditingLabel(true);
    }

    return (
        <>
            <defs>
                <EdgeMarkerDefinition
                    id={startMarkerId}
                    marker={data.line.startMarker}
                    color={lineColor}
                    width={data.line.width}
                />
                <EdgeMarkerDefinition
                    id={endMarkerId}
                    marker={data.line.endMarker}
                    color={lineColor}
                    width={data.line.width}
                />
            </defs>
            {selected
                ? // Soft wide strokes make a glow in the color of the line
                  [
                      { extra: 14, opacity: 0.06 },
                      { extra: 9, opacity: 0.1 },
                      { extra: 4, opacity: 0.18 },
                  ].map((glow) => (
                      <path
                          key={glow.extra}
                          d={path}
                          fill="none"
                          stroke={lineColor}
                          strokeWidth={data.line.width + glow.extra}
                          strokeOpacity={glow.opacity}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          pointerEvents="none"
                      />
                  ))
                : null}
            <BaseEdge
                id={id}
                path={path}
                markerStart={
                    data.line.startMarker === "none" ? undefined : `url(#${startMarkerId})`
                }
                markerEnd={data.line.endMarker === "none" ? undefined : `url(#${endMarkerId})`}
                interactionWidth={24}
                className={flowingDashes ? "arko-edge-flow" : undefined}
                style={{
                    ...(flowingDashes
                        ? { animationDuration: `${dashFlowDuration[data.animation.speed]}s` }
                        : null),
                    stroke: lineColor,
                    strokeWidth: data.line.width,
                    strokeDasharray: dashArray,
                    strokeLinecap: data.line.style === "dotted" ? "round" : "butt",
                    strokeLinejoin: "round",
                }}
            />
            <path
                d={path}
                fill="none"
                stroke="transparent"
                strokeWidth={24}
                pointerEvents="stroke"
                onDoubleClick={startEditingLabel}
            />
            {(
                [
                    ["start", data.line.startMultiplicity, sourceX, sourceY, sourcePosition],
                    ["end", data.line.endMultiplicity, targetX, targetY, targetPosition],
                ] as const
            ).map(([key, value, x, y, side]) => {
                if (!value) return null;
                const dx = side === "left" ? -24 : side === "right" ? 24 : 18;
                const dy = side === "top" ? -20 : side === "bottom" ? 20 : -12;
                return (
                    <text
                        key={key}
                        x={x + dx}
                        y={y + dy}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={12}
                        fontWeight={600}
                        className={labelColorClassName}
                        style={labelColorStyle}
                        stroke="var(--background)"
                        strokeWidth={3}
                        paintOrder="stroke"
                        pointerEvents="none"
                    >
                        {value}
                    </text>
                );
            })}
            {data.animation.enabled && data.animation.mode !== "dash" && !reduceMotion ? (
                <g pointerEvents="none">
                    {data.animation.mode === "icon" ? (
                        <>
                            <circle
                                r="13"
                                fill={carrierBackground}
                                stroke={lineColor}
                                strokeWidth="1"
                            />
                            {brandedCarrier ? (
                                // A brand logo is plain HTML which an svg only shows inside this
                                <foreignObject x="-8" y="-8" width="16" height="16">
                                    {createElement(animationIcon, { className: "size-4" })}
                                </foreignObject>
                            ) : (
                                createElement(animationIcon, {
                                    x: -8,
                                    y: -8,
                                    width: 16,
                                    height: 16,
                                    color: carrierColor,
                                    strokeWidth: 1.8,
                                })
                            )}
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
                        // A logo reads wrong when turned along the line
                        rotate={data.animation.mode === "icon" && !brandedCarrier ? "auto" : "0"}
                    />
                </g>
            ) : null}
            {data.label && !editingLabel ? (
                <text
                    x={labelCenter.x}
                    y={labelCenter.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    style={labelColorStyle}
                    fontSize={LABEL_FONT_SIZE}
                    fontWeight={LABEL_FONT_WEIGHT}
                    transform={`rotate(${labelPlacement.angle} ${labelCenter.x} ${labelCenter.y})`}
                    // A halo in the canvas color keeps the text readable where it crosses the line.
                    stroke="var(--background)"
                    strokeWidth={4}
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    className={`cursor-text select-none ${labelColorClassName ?? ""}`}
                    onDoubleClick={startEditingLabel}
                >
                    {data.label}
                </text>
            ) : null}
            {selected && soleEdgeSelection && !editingLabel ? (
                <EdgeToolbar edgeId={id} x={labelX} y={labelY - 12} alignX="center" alignY="bottom">
                    <ConnectionToolbar id={id} data={data} />
                </EdgeToolbar>
            ) : null}
            {editingLabel ? (
                <EdgeLabelRenderer>
                    <input
                        autoFocus
                        defaultValue={data.label}
                        maxLength={CONNECTION_LABEL_MAX_LENGTH}
                        aria-label="Connection label"
                        spellCheck={false}
                        placeholder="Label"
                        className="nodrag nopan pointer-events-auto absolute field-sizing-content max-w-72 min-w-20 rounded-lg border border-foreground/30 bg-background px-3 py-1 text-center text-xs font-semibold text-foreground shadow-lg ring-4 ring-foreground/10 outline-none selection:bg-foreground/15 placeholder:font-normal placeholder:text-muted-foreground"
                        style={{
                            transform: `translate(-50%, -100%) translate(${labelX}px, ${labelY - 8}px)`,
                        }}
                        onFocus={(event) => event.currentTarget.select()}
                        onPointerDown={(event) => event.stopPropagation()}
                        onKeyDown={(event) => {
                            event.stopPropagation();
                            if (event.key === "Enter") event.currentTarget.blur();
                            if (event.key === "Escape") {
                                event.currentTarget.value = data.label;
                                event.currentTarget.blur();
                            }
                        }}
                        onBlur={(event) => {
                            const label = event.currentTarget.value.trim();
                            setEditingLabel(false);
                            if (label !== data.label) updateConnection(id, { ...data, label });
                        }}
                    />
                </EdgeLabelRenderer>
            ) : null}
            {selected && !self && data.line.shape === "smooth-step" ? (
                <SegmentHandles
                    segments={smoothStepRoute.segments}
                    color={lineColor}
                    onMoveStart={startMovingSegment}
                    onNudge={nudgeSegment}
                />
            ) : null}
        </>
    );
});
