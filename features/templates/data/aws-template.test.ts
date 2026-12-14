import { describe, expect, it } from "vitest";
import { createAwsTemplateDocument } from "./aws-template";

describe("aws template", () => {
    const document = createAwsTemplateDocument("template");
    const absolute = (id: string) => {
        const node = document.nodes.find((item) => item.id === id)!;
        const parent = document.nodes.find((item) => item.id === node.parentId);
        return {
            x: node.position.x + (parent?.position.x ?? 0) + node.width! / 2,
            y: node.position.y + (parent?.position.y ?? 0) + node.height! / 2,
        };
    };

    it("draws every cloud service with an AWS icon inside its zones", () => {
        const components = document.nodes.filter((node) => node.type === "component");
        expect(components).toHaveLength(14);
        expect(
            components.filter(
                (node) => node.type === "component" && node.data.icon.startsWith("aws:"),
            ),
        ).toHaveLength(13);
        expect(document.nodes.filter((node) => node.type === "group")).toHaveLength(3);
        // groups come first, so React Flow can place the nodes they hold
        const firstComponent = document.nodes.findIndex((node) => node.type === "component");
        expect(document.nodes.slice(firstComponent).every((node) => node.type !== "group")).toBe(
            true,
        );
    });

    it("mirrors the two Availability Zones about the request path", () => {
        const middle = absolute("alb").y;
        for (const id of ["users", "cloudfront", "cache"]) expect(absolute(id).y).toBe(middle);
        for (const [above, below] of [
            ["route53", "cognito"],
            ["waf", "s3"],
            ["acm", "cloudwatch"],
            ["ecs-a", "ecs-b"],
            ["writer", "reader"],
        ]) {
            expect(absolute(above).x).toBe(absolute(below).x);
            expect(middle - absolute(above).y).toBe(absolute(below).y - middle);
        }
    });

    it("joins every connection between nodes of the template", () => {
        const ids = new Set(document.nodes.map((node) => node.id));
        expect(document.edges).toHaveLength(15);
        for (const edge of document.edges) {
            expect(ids.has(edge.source) && ids.has(edge.target)).toBe(true);
            expect(edge.data.line.shape).not.toBe("smooth-step");
        }
    });
});
