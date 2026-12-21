import { ViewportPortal } from "@xyflow/react";
import type { NodeAlignment } from "@/features/diagram/model/alignment-guides";

export function AlignmentGuides({ alignment, zoom }: { alignment: NodeAlignment; zoom: number }) {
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
                const tick = 10 / zoom;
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
                                    ? { left: 0, right: 0, top: "50%", height: thickness }
                                    : { top: 0, bottom: 0, left: "50%", width: thickness }
                            }
                        />
                        <span
                            className="absolute bg-primary"
                            style={
                                horizontal
                                    ? { left: 0, top: 0, bottom: 0, width: thickness }
                                    : { top: 0, left: 0, right: 0, height: thickness }
                            }
                        />
                        <span
                            className="absolute bg-primary"
                            style={
                                horizontal
                                    ? { right: 0, top: 0, bottom: 0, width: thickness }
                                    : { bottom: 0, left: 0, right: 0, height: thickness }
                            }
                        />
                    </span>
                );
            })}
        </ViewportPortal>
    );
}
