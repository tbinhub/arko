import { useViewport, ViewportPortal } from "@xyflow/react";
import type { NodeAlignment } from "@/features/diagram/model/alignment-guides";

export function AlignmentGuides({ alignment }: { alignment: NodeAlignment }) {
    const { zoom } = useViewport();
    const thickness = 1.5 / zoom;

    return (
        <ViewportPortal>
            {alignment.vertical.map((line) => (
                <span
                    key={`vertical-${line.coordinate}`}
                    data-slot="alignment-guide-vertical"
                    className="pointer-events-none absolute z-50 border-l border-dashed border-pink-500"
                    style={{
                        left: line.coordinate - thickness / 2,
                        top: line.start,
                        height: line.end - line.start,
                        borderLeftWidth: thickness,
                    }}
                />
            ))}
            {alignment.horizontal.map((line) => (
                <span
                    key={`horizontal-${line.coordinate}`}
                    data-slot="alignment-guide-horizontal"
                    className="pointer-events-none absolute z-50 border-t border-dashed border-pink-500"
                    style={{
                        left: line.start,
                        top: line.coordinate - thickness / 2,
                        width: line.end - line.start,
                        borderTopWidth: thickness,
                    }}
                />
            ))}
            {alignment.spacing.map((item) => {
                const horizontal = item.axis === "x";
                const tick = 16 / zoom;
                const line = 2.5 / zoom;
                return (
                    <span
                        key={`spacing-${item.axis}-${item.start}`}
                        data-slot="alignment-guide-spacing"
                        className="pointer-events-none absolute z-50"
                        style={
                            horizontal
                                ? {
                                      left: item.start,
                                      top: item.cross - tick / 2,
                                      width: item.end - item.start,
                                      height: tick,
                                  }
                                : {
                                      left: item.cross - tick / 2,
                                      top: item.start,
                                      width: tick,
                                      height: item.end - item.start,
                                  }
                        }
                    >
                        <span
                            className="absolute bg-primary"
                            style={
                                horizontal
                                    ? { left: 0, right: 0, top: "50%", height: line }
                                    : { top: 0, bottom: 0, left: "50%", width: line }
                            }
                        />
                        <span
                            className="absolute bg-primary"
                            style={
                                horizontal
                                    ? { left: 0, top: 0, bottom: 0, width: line }
                                    : { top: 0, left: 0, right: 0, height: line }
                            }
                        />
                        <span
                            className="absolute bg-primary"
                            style={
                                horizontal
                                    ? { right: 0, top: 0, bottom: 0, width: line }
                                    : { bottom: 0, left: 0, right: 0, height: line }
                            }
                        />
                        <span
                            className="absolute left-1/2 rounded-full bg-primary px-1.5 py-0.5 text-[11px] leading-none font-semibold whitespace-nowrap text-primary-foreground"
                            style={{
                                top: `calc(50% - ${8 / zoom}px)`,
                                transformOrigin: "50% 100%",
                                transform: `translate(-50%, -100%) scale(${1 / zoom})`,
                            }}
                        >
                            {Math.round(item.end - item.start)}
                        </span>
                    </span>
                );
            })}
        </ViewportPortal>
    );
}
