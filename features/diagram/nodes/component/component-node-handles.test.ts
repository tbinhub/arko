import { Position } from "@xyflow/react";
import { describe, expect, it } from "vitest";
import { getComponentConnectionHandles } from "./component-node-handles";

describe("component node handles", () => {
    it.each(["rectangle", "none"] as const)(
        "provides three connection points per edge for %s nodes",
        (shape) => {
            const handles = getComponentConnectionHandles(shape);

            expect(handles).toHaveLength(12);
            for (const position of [Position.Top, Position.Right, Position.Bottom, Position.Left]) {
                expect(handles.filter((handle) => handle.position === position)).toHaveLength(3);
            }
        },
    );

    it("provides four cardinal connection points for circle nodes", () => {
        expect(getComponentConnectionHandles("circle")).toEqual([
            { id: Position.Top, position: Position.Top },
            { id: Position.Right, position: Position.Right },
            { id: Position.Bottom, position: Position.Bottom },
            { id: Position.Left, position: Position.Left },
        ]);
    });

    it("preserves the legacy center handle ids", () => {
        const ids = getComponentConnectionHandles("rectangle").map(({ id }) => id);

        expect(ids).toEqual(
            expect.arrayContaining([Position.Top, Position.Right, Position.Bottom, Position.Left]),
        );
    });
});
