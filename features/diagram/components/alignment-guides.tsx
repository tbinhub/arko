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
        </ViewportPortal>
    );
}
