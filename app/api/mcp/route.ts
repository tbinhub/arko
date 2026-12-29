import { env } from "@/lib/env";
import { handleBody } from "@/features/mcp/server";

// A stateless MCP server over streamable HTTP: each request is answered on its own
const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, accept, mcp-protocol-version, mcp-session-id",
    "Access-Control-Expose-Headers": "mcp-session-id",
    "Cache-Control": "no-store",
};

// A small limit per address keeps one client from using all the layout time
const WINDOW_MS = 60_000;
const LIMIT = 90;
const hits = new Map<string, number[]>();

function limited(address: string) {
    const now = Date.now();
    const recent = (hits.get(address) ?? []).filter((time) => now - time < WINDOW_MS);
    recent.push(now);
    hits.set(address, recent);
    if (hits.size > 5000) {
        for (const [key, times] of hits)
            if (now - times[times.length - 1] > WINDOW_MS) hits.delete(key);
    }
    return recent.length > LIMIT;
}

export async function POST(request: Request) {
    const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
    if (limited(address)) {
        return Response.json(
            {
                jsonrpc: "2.0",
                id: null,
                error: { code: -32000, message: "Too many requests. Wait a minute." },
            },
            { status: 429, headers: { ...cors, "Retry-After": "60" } },
        );
    }
    const text = await request.text();
    const { status, body } = await handleBody(text, { origin: env.APP_URL });
    if (body === null) return new Response(null, { status, headers: cors });
    return Response.json(body, { status, headers: cors });
}

export function GET() {
    return new Response("This server answers POST requests with JSON-RPC.", {
        status: 405,
        headers: { ...cors, Allow: "POST, OPTIONS" },
    });
}

export function OPTIONS() {
    return new Response(null, { status: 204, headers: cors });
}
