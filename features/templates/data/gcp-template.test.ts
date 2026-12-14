import { describe, expect, it } from "vitest";
import { createGcpTemplateDocument } from "./gcp-template";

describe("google cloud template", () => {
    const document = createGcpTemplateDocument("template");
    const centre = (id: string) => {
        const node = document.nodes.find((item) => item.id === id)!;
        return { x: node.position.x + node.width! / 2, y: node.position.y + node.height! / 2 };
    };

    it("draws every cloud service with a Google Cloud icon", () => {
        const icons = document.nodes.map((node) => node.type === "component" && node.data.icon);
        expect(icons.filter((icon) => String(icon).startsWith("gcp:"))).toHaveLength(10);
        expect(document.nodes).toHaveLength(12);
    });

    it("runs the request path along one row and evenly spaced", () => {
        const path = ["website", "cdn", "global-lb", "web", "internal-lb", "app", "sql"].map(
            centre,
        );
        expect(new Set(path.map((point) => point.y)).size).toBe(1);
        const gaps = path.slice(1).map((point, index) => point.x - path[index].x);
        expect(new Set(gaps).size).toBe(1);
    });

    it("hangs each supporting service straight above or below the step that uses it", () => {
        for (const edge of document.edges) {
            const [source, target] = [centre(edge.source), centre(edge.target)];
            expect(source.x === target.x || source.y === target.y).toBe(true);
            expect(edge.data.line.bendPoints).toEqual([]);
        }
        expect(document.edges).toHaveLength(11);
    });
});
