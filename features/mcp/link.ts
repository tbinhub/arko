import { deflateRawSync, inflateRawSync } from "node:zlib";

// A diagram travels in the part of a link after the hash so no server ever sees it
// The text is compressed and written in url safe base64
export const LINK_PARAM = "d";
export const LINK_MAX_CHARS = 60_000;

export function encodeDiagramPayload(text: string) {
    return deflateRawSync(Buffer.from(text, "utf8")).toString("base64url");
}

export function decodeDiagramPayload(payload: string, maxBytes = 10 * 1024 * 1024) {
    return inflateRawSync(Buffer.from(payload, "base64url"), {
        maxOutputLength: maxBytes,
    }).toString("utf8");
}

// Returns the link that opens the diagram in Arko or null when it is too long to share as a link
export function buildOpenLink(origin: string, text: string) {
    const link = `${origin.replace(/\/$/, "")}/import#${LINK_PARAM}=${encodeDiagramPayload(text)}`;
    return link.length <= LINK_MAX_CHARS ? link : null;
}

// Reads the payload out of a link made by buildOpenLink
export function readOpenLink(link: string) {
    const match = new RegExp(`#${LINK_PARAM}=([A-Za-z0-9_-]+)`).exec(link);
    return match ? decodeDiagramPayload(match[1]) : null;
}
