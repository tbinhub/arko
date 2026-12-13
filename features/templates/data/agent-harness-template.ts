import type { ConnectionEdge } from "@/features/diagram/edges/connection/connection-edge.types";
import type {
    ComponentNode,
    CreateComponentNodeDataInput,
} from "@/features/diagram/nodes/component/component-node.types";
import {
    diagramSchemaVersion,
    type DiagramDocument,
    type DiagramNode,
} from "@/features/diagram/model/types";
import type { DiagramTemplate } from "@/features/templates/model/types";
import { component, connection, group, inGroup } from "./template-helpers";

// Every component is 120px square. Groups pad 32px on the sides and 48px on top, and components
// sit 96px apart so edge labels fit between them.
const nodeSize = 120;
const gap = 96;
const padding = 32;
const top = 48;
const groupHeight = top + nodeSize + padding;

function groupWidth(columns: number) {
    return padding * 2 + columns * nodeSize + (columns - 1) * gap;
}

function columnX(column: number) {
    return padding + column * (nodeSize + gap);
}

// Three group columns mirrored around the centre axis, with governance above and observability
// below the core, so the agent loop sits at the exact centre of the diagram. The client and state
// groups flank the context manager from above and below, joined to it by mirrored curves.
const columnGap = 120;
const leftWidth = groupWidth(2);
const centerWidth = groupWidth(3);
const centerX = leftWidth + columnGap;
const rightX = centerX + centerWidth + columnGap;
const bandGap = 200;
const rows = [0, 1, 2, 3].map((row) => row * (groupHeight + bandGap));

export function createAgentHarnessTemplateDocument(diagramId: string): DiagramDocument {
    // Template definitions are deterministic so Next.js can safely prerender their preview pages.
    // A fresh timestamp is applied when a user creates a project from this document.
    const timestamp = "2026-01-01T00:00:00.000Z";

    function member(
        parent: string,
        id: string,
        column: number,
        input: CreateComponentNodeDataInput,
    ): ComponentNode {
        return inGroup(
            parent,
            component(id, columnX(column), top, {
                layout: "vertical",
                ...input,
                appearance: { shadow: true, ...input.appearance },
            }),
        );
    }

    const nodes: DiagramNode[] = [
        group("safety", centerX, rows[0], centerWidth, groupHeight, {
            title: "Safety & Governance",
            color: "red",
        }),
        group("interface", 0, rows[0], leftWidth, groupHeight, {
            title: "Client & Interface",
            color: "blue",
        }),
        group("core", centerX, rows[1], centerWidth, groupHeight, {
            title: "Agent Core",
            color: "violet",
        }),
        group("tools", rightX, rows[0], leftWidth, groupHeight, {
            title: "Tools & Integrations",
            color: "green",
        }),
        group("state", 0, rows[2], leftWidth, groupHeight, {
            title: "State",
            color: "amber",
        }),
        group("model", centerX, rows[2], centerWidth, groupHeight, {
            title: "Model Layer",
            color: "pink",
        }),
        group("execution", rightX, rows[1], leftWidth, groupHeight, {
            title: "Runtime",
            color: "green",
        }),
        group("observability", centerX, rows[3], centerWidth, groupHeight, {
            title: "Observability & Evals",
            color: "gray",
        }),

        member("safety", "hooks", 0, {
            title: "Hooks",
            description: "Runs custom commands before and after every tool call.",
            icon: "tabler:agent-hooks",
            appearance: { preset: "red" },
        }),
        member("safety", "permission-gate", 1, {
            title: "Permission Gate",
            description: "Allows, denies, or asks the user before an action runs.",
            icon: "tabler:permission-gate",
            appearance: { preset: "red" },
        }),
        member("safety", "guardrails", 2, {
            title: "Guardrails",
            description: "Validates tool input and output against safety policies.",
            icon: "tabler:guardrail",
            appearance: { preset: "red" },
        }),

        member("interface", "user", 0, {
            title: "User",
            description: "A person who gives the agent goals and reviews its work.",
            icon: "user",
            appearance: { preset: "blue" },
        }),
        member("interface", "client", 1, {
            title: "Client",
            description: "CLI, IDE extension, or API that streams the agent's progress.",
            icon: "laptop",
            appearance: { preset: "blue" },
        }),

        member("core", "context-manager", 0, {
            title: "Context Manager",
            description: "Builds the prompt and compacts old turns to stay within limits.",
            icon: "tabler:context-manager",
            appearance: { preset: "violet" },
        }),
        member("core", "agent-loop", 1, {
            title: "Agent Loop",
            description: "Calls the model, runs requested tools, and repeats until done.",
            icon: "tabler:agent-loop",
            appearance: { preset: "violet" },
        }),
        member("core", "sub-agents", 2, {
            title: "Sub-agents",
            description: "Isolated workers that explore in parallel and return summaries.",
            icon: "tabler:multi-agent",
            appearance: { preset: "violet" },
        }),

        member("tools", "tool-registry", 0, {
            title: "Tool Registry",
            description: "Describes built-in tools and skills as schemas for the model.",
            icon: "tabler:tool-server",
            appearance: { preset: "green" },
        }),
        member("tools", "mcp-servers", 1, {
            title: "MCP Servers",
            description: "External tools and data sources connected over MCP.",
            icon: "tabler:mcp-server",
            appearance: { preset: "green" },
        }),

        member("state", "agent-memory", 0, {
            title: "Agent Memory",
            description: "Keeps durable facts and project notes across sessions.",
            icon: "tabler:agent-memory",
            appearance: { preset: "amber" },
        }),

        member("state", "session-store", 1, {
            title: "Session Store",
            description: "Persists conversations so a run can be resumed or rewound.",
            icon: "tabler:session-store",
            appearance: { preset: "amber" },
        }),
        member("model", "language-model", 0, {
            title: "Language Model",
            description: "The primary model that reasons and chooses the next action.",
            icon: "tabler:language-model",
            appearance: { preset: "violet" },
        }),
        member("model", "model-gateway", 1, {
            title: "Model Gateway",
            description: "Routes requests, applies prompt caching, and handles retries.",
            icon: "tabler:model-gateway",
            appearance: { preset: "violet" },
        }),
        member("model", "small-model", 2, {
            title: "Small Model",
            description: "A fast, cheap model for summaries and classification.",
            icon: "tabler:small-model",
            appearance: { preset: "violet" },
        }),

        member("execution", "code-sandbox", 0, {
            title: "Sandbox",
            description: "Runs shell commands and code in an isolated environment.",
            icon: "tabler:code-sandbox",
            appearance: { preset: "green" },
        }),
        member("execution", "workspace", 1, {
            title: "Workspace",
            description: "The project files and repository the agent reads and edits.",
            icon: "folder-git",
            appearance: { preset: "green" },
        }),

        member("observability", "evals", 0, {
            title: "Evals",
            description: "Scores runs against test cases to catch regressions.",
            icon: "tabler:model-evaluator",
            appearance: { preset: "slate" },
        }),
        member("observability", "tracing", 1, {
            title: "Tracing",
            description: "Records every model call and tool call as a trace.",
            icon: "tabler:agent-tracing",
            appearance: { preset: "slate" },
        }),
        member("observability", "usage", 2, {
            title: "Cost & Usage",
            description: "Tracks tokens, latency, and spend for each run.",
            icon: "gauge",
            appearance: { preset: "slate" },
        }),
    ];

    const edges: ConnectionEdge[] = [
        connection({
            id: "user-client",
            source: "user",
            target: "client",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Prompt",
            preset: "blue",
            animationText: "ASK",
        }),
        connection({
            id: "client-context",
            source: "client",
            target: "context-manager",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Task",
            preset: "blue",
            animationText: "TASK",
        }),
        connection({
            id: "session-context",
            source: "session-store",
            target: "context-manager",
            sourceHandle: "right",
            targetHandle: "left",
            label: "History",
            preset: "amber",
            animationText: "RESUME",
            bidirectional: true,
        }),
        connection({
            id: "session-memory",
            source: "session-store",
            target: "agent-memory",
            sourceHandle: "left",
            targetHandle: "right",
            label: "Distill",
            preset: "amber",
            animationText: "FACTS",
        }),
        connection({
            id: "context-loop",
            source: "context-manager",
            target: "agent-loop",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Context",
            preset: "violet",
            animationText: "PROMPT",
        }),
        connection({
            id: "loop-subagents",
            source: "agent-loop",
            target: "sub-agents",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Delegate",
            preset: "violet",
            animationText: "TASK",
            bidirectional: true,
        }),
        connection({
            id: "loop-permission",
            source: "agent-loop",
            target: "permission-gate",
            sourceHandle: "top",
            targetHandle: "bottom",
            label: "Action",
            preset: "red",
            animationText: "CALL",
        }),
        connection({
            id: "hooks-permission",
            source: "hooks",
            target: "permission-gate",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Pre-hook",
            preset: "red",
            animationText: "HOOK",
        }),
        connection({
            id: "permission-guardrails",
            source: "permission-gate",
            target: "guardrails",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Policy",
            preset: "red",
            animationText: "CHECK",
        }),
        connection({
            id: "guardrails-tools",
            source: "guardrails",
            target: "tool-registry",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Approved call",
            shape: "smooth-step",
            preset: "green",
            animationText: "CALL",
        }),
        connection({
            id: "tools-mcp",
            source: "tool-registry",
            target: "mcp-servers",
            sourceHandle: "right",
            targetHandle: "left",
            label: "MCP",
            preset: "green",
            animationText: "MCP",
        }),
        connection({
            id: "tools-sandbox",
            source: "tool-registry",
            target: "code-sandbox",
            sourceHandle: "bottom",
            targetHandle: "top",
            label: "Execute",
            preset: "green",
            animationText: "RUN",
        }),
        connection({
            id: "sandbox-workspace",
            source: "code-sandbox",
            target: "workspace",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Read & write",
            preset: "green",
            animationText: "FILES",
        }),
        connection({
            id: "loop-gateway",
            source: "agent-loop",
            target: "model-gateway",
            sourceHandle: "bottom",
            targetHandle: "top",
            label: "Inference",
            preset: "violet",
            animationText: "PROMPT",
        }),
        connection({
            id: "gateway-model",
            source: "model-gateway",
            target: "language-model",
            sourceHandle: "left",
            targetHandle: "right",
            label: "Reasoning",
            preset: "violet",
            animationText: "TOKENS",
            bidirectional: true,
        }),
        connection({
            id: "gateway-small",
            source: "model-gateway",
            target: "small-model",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Summaries",
            preset: "violet",
            animationText: "TEXT",
        }),
        connection({
            id: "gateway-tracing",
            source: "model-gateway",
            target: "tracing",
            sourceHandle: "bottom",
            targetHandle: "top",
            label: "Traces",
            preset: "slate",
            animationText: "TRACE",
        }),
        connection({
            id: "tracing-evals",
            source: "tracing",
            target: "evals",
            sourceHandle: "left",
            targetHandle: "right",
            label: "Score",
            preset: "slate",
            animationText: "EVAL",
        }),
        connection({
            id: "tracing-usage",
            source: "tracing",
            target: "usage",
            sourceHandle: "right",
            targetHandle: "left",
            label: "Metrics",
            preset: "slate",
            animationText: "STATS",
        }),
    ];

    return {
        schemaVersion: diagramSchemaVersion,
        id: diagramId,
        title: "Agent Architecture",
        createdAt: timestamp,
        updatedAt: timestamp,
        viewport: { x: 0, y: 0, zoom: 1 },
        nodes,
        edges,
    };
}

export const agentHarnessTemplate: DiagramTemplate = {
    id: "agent-harness",
    title: "Agent Architecture",
    category: "AI architecture",
    createDocument: createAgentHarnessTemplateDocument,
};
