import { buildGuideText } from "@/features/diagram/model/agent-docs";
import { MAX_INPUT_CHARS, tools, type ToolContext } from "./tools";

export const MCP_SERVER_NAME = "arko";
export const MCP_SERVER_VERSION = "1.0.0";
const SUPPORTED_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const instructions = [
    "Arko draws software architecture and system diagrams. You do the thinking and Arko does the drawing.",
    "Call arko_guide once, find icons with arko_icons, write a spec, fix it with arko_check, then call arko_create and give the user the link it returns.",
    "To change a diagram call arko_read, edit the spec and call arko_create again.",
].join(" ");

type Id = string | number | null;
type Message = { jsonrpc?: unknown; id?: Id; method?: unknown; params?: unknown };
type Reply = {
    jsonrpc: "2.0";
    id: Id;
    result?: unknown;
    error?: { code: number; message: string };
};

function fail(id: Id, code: number, message: string): Reply {
    return { jsonrpc: "2.0", id, error: { code, message } };
}

function record(value: unknown): Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : {};
}

const resources = [
    {
        uri: "arko://guide",
        name: "Arko drawing guide",
        description: "Rules for clear diagrams and the full spec format.",
        mimeType: "text/markdown",
    },
];

const prompts = [
    {
        name: "draw_diagram",
        description: "Draw a diagram in Arko from a description.",
        arguments: [{ name: "request", description: "What to draw.", required: true }],
    },
];

async function callTool(params: Record<string, unknown>, context: ToolContext) {
    const tool = tools.find((item) => item.name === params.name);
    if (!tool) return null;
    const args = record(params.arguments);
    try {
        const { ok, data } = (
            tool.run as (
                a: Record<string, unknown>,
                c: ToolContext,
            ) => { ok: boolean; data: unknown }
        )(args, context);
        return {
            content: [{ type: "text", text: JSON.stringify(data) }],
            structuredContent: data,
            isError: !ok,
        };
    } catch {
        return {
            content: [
                { type: "text", text: JSON.stringify({ error: "The tool failed on this input." }) },
            ],
            isError: true,
        };
    }
}

// Answers one JSON-RPC message, or returns null for a notification that needs no answer
export async function handleMessage(message: Message, context: ToolContext): Promise<Reply | null> {
    const id = message.id ?? null;
    const isNotification = message.id === undefined;
    if (message.jsonrpc !== "2.0" || typeof message.method !== "string") {
        return isNotification ? null : fail(id, -32600, "Not a JSON-RPC request.");
    }
    const params = record(message.params);
    switch (message.method) {
        case "initialize": {
            const asked = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
            return {
                jsonrpc: "2.0",
                id,
                result: {
                    protocolVersion: SUPPORTED_VERSIONS.includes(asked)
                        ? asked
                        : SUPPORTED_VERSIONS[0],
                    capabilities: { tools: { listChanged: false }, resources: {}, prompts: {} },
                    serverInfo: {
                        name: MCP_SERVER_NAME,
                        title: "Arko",
                        version: MCP_SERVER_VERSION,
                    },
                    instructions,
                },
            };
        }
        case "ping":
            return { jsonrpc: "2.0", id, result: {} };
        case "tools/list":
            return {
                jsonrpc: "2.0",
                id,
                result: {
                    tools: tools.map(({ name, title, description, inputSchema, annotations }) => ({
                        name,
                        title,
                        description,
                        inputSchema,
                        annotations,
                    })),
                },
            };
        case "tools/call": {
            const result = await callTool(params, context);
            return result
                ? { jsonrpc: "2.0", id, result }
                : fail(id, -32602, `Unknown tool "${String(params.name)}".`);
        }
        case "resources/list":
            return { jsonrpc: "2.0", id, result: { resources } };
        case "resources/read":
            if (params.uri !== "arko://guide") return fail(id, -32002, "Unknown resource.");
            return {
                jsonrpc: "2.0",
                id,
                result: {
                    contents: [
                        { uri: "arko://guide", mimeType: "text/markdown", text: buildGuideText() },
                    ],
                },
            };
        case "prompts/list":
            return { jsonrpc: "2.0", id, result: { prompts } };
        case "prompts/get": {
            if (params.name !== "draw_diagram") return fail(id, -32602, "Unknown prompt.");
            const request = String(record(params.arguments).request ?? "").slice(0, 4000);
            return {
                jsonrpc: "2.0",
                id,
                result: {
                    messages: [
                        {
                            role: "user",
                            content: {
                                type: "text",
                                text: `Draw this in Arko: ${request}\n\nRead the arko_guide tool first, find icons with arko_icons, check the spec with arko_check and finish with arko_create.`,
                            },
                        },
                    ],
                },
            };
        }
        default:
            return isNotification
                ? null
                : fail(id, -32601, `Method "${message.method}" is not supported.`);
    }
}

// Handles the body of one HTTP request, a message or a batch of them
export async function handleBody(text: string, context: ToolContext) {
    if (text.length > MAX_INPUT_CHARS)
        return { status: 413, body: fail(null, -32600, "The request is too large.") };
    let parsed: unknown;
    try {
        parsed = JSON.parse(text);
    } catch {
        return { status: 400, body: fail(null, -32700, "The body is not valid JSON.") };
    }
    if (Array.isArray(parsed)) {
        if (parsed.length === 0 || parsed.length > 20) {
            return { status: 400, body: fail(null, -32600, "A batch holds 1 to 20 messages.") };
        }
        const replies = (
            await Promise.all(parsed.map((item) => handleMessage(record(item), context)))
        ).filter((reply): reply is Reply => reply !== null);
        return replies.length ? { status: 200, body: replies } : { status: 202, body: null };
    }
    const reply = await handleMessage(record(parsed), context);
    return reply ? { status: 200, body: reply } : { status: 202, body: null };
}
