import { describe, expect, it } from "vitest";
import { DEFAULT_CONNECTION_EDGE_DATA } from "./connection-edge.constants";
import { applyRelationship, matchRelationship, relationshipOptions } from "./relationship-presets";

const line = DEFAULT_CONNECTION_EDGE_DATA.line;

describe("relationship presets", () => {
    it("draws UML relationships with their standard ends and line style", () => {
        const realization = applyRelationship("uml", line, "realization");
        expect(realization).toMatchObject({
            startMarker: "none",
            endMarker: "triangle-open",
            style: "dashed",
            shape: line.shape,
        });
        expect(matchRelationship("uml", realization)).toBe("realization");
        expect(matchRelationship("uml", applyRelationship("uml", line, "composition"))).toBe(
            "composition",
        );
        expect(matchRelationship("uml", line)).toBe("custom");
    });

    it("reads table cardinality from the crow's foot ends, whatever their optionality", () => {
        expect(
            matchRelationship("erd", {
                ...line,
                startMarker: "crow-zero-one",
                endMarker: "crow-many",
            }),
        ).toBe("one-to-many");
        expect(matchRelationship("erd", applyRelationship("erd", line, "many-to-one"))).toBe(
            "many-to-one",
        );
        expect(matchRelationship("erd", line)).toBe("custom");
    });

    it("offers the relationships of each diagram kind and a way back to custom ends", () => {
        expect(relationshipOptions("erd").map((option) => option.label)).toEqual([
            "One to one",
            "One to many",
            "Many to one",
            "Many to many",
            "Custom",
        ]);
        expect(relationshipOptions("uml")).toHaveLength(7);
        expect(applyRelationship("uml", line, "custom")).toBe(line);
    });
});
