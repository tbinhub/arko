import { describe, expect, it } from "vitest";
import { traceDependencies } from "./dependency-trace";

const edge = (id: string, source: string, target: string) => ({ id, source, target });

describe("dependency trace", () => {
    const edges = [
        edge("1", "web", "api"),
        edge("2", "api", "db"),
        edge("3", "api", "cache"),
        edge("4", "worker", "db"),
        edge("5", "docs", "wiki"),
    ];

    it("follows lines forward and backward through other nodes", () => {
        const trace = traceDependencies(edges, "api");

        expect([...trace.downstream].sort()).toEqual(["cache", "db"]);
        expect([...trace.upstream]).toEqual(["web"]);
        expect([...trace.edgeIds].sort()).toEqual(["1", "2", "3"]);
    });

    it("does not treat a sibling that shares a target as a caller", () => {
        const trace = traceDependencies(edges, "db");

        expect([...trace.upstream].sort()).toEqual(["api", "web", "worker"]);
        expect(trace.downstream.size).toBe(0);
    });

    it("stops on a cycle and never lists the node itself", () => {
        const loop = [edge("a", "x", "y"), edge("b", "y", "z"), edge("c", "z", "x")];
        const trace = traceDependencies(loop, "x");

        expect([...trace.downstream].sort()).toEqual(["y", "z"]);
        expect(trace.downstream.has("x")).toBe(false);
        expect(trace.edgeIds.size).toBe(3);
    });

    it("leaves a node with no lines alone", () => {
        const trace = traceDependencies(edges, "lonely");

        expect(trace.downstream.size + trace.upstream.size + trace.edgeIds.size).toBe(0);
    });
});
