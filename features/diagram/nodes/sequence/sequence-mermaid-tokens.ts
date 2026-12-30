export type MermaidTokenKind = "keyword" | "arrow" | "comment" | "text" | "type" | "plain";
export type MermaidToken = { text: string; kind: MermaidTokenKind };

const keywords =
    "sequenceDiagram|participant|actor|title|autonumber|note|over|left of|right of|as|alt|else|opt|loop|par|and|break|critical|option|end|box|rect|activate|deactivate|create|destroy";
// Statements whose keyword is followed by free text
const textStatement =
    /^(\s*)(title|alt|else|opt|loop|par|and|break|critical|option|box|rect)\b(.*)$/i;
const pieces = new RegExp(
    `(@\\{[^}]*\\})|(<<->>|<<-->>|-->>|->>|--x|-x|--\\)|-\\)|-->|->)|\\b(${keywords})\\b`,
    "gi",
);

// Splits one line into colored pieces that join back into the same line
export function tokenizeMermaidLine(line: string): MermaidToken[] {
    if (/^\s*%%/.test(line)) return [{ text: line, kind: "comment" }];
    const statement = textStatement.exec(line);
    if (statement) {
        const [, indent, word, rest] = statement;
        return [
            { text: indent, kind: "plain" as const },
            { text: word, kind: "keyword" as const },
            { text: rest, kind: "text" as const },
        ].filter((token) => token.text);
    }
    // What follows the first colon outside a type annotation is the message itself
    const colon = line.replace(/@\{[^}]*\}/g, (found) => " ".repeat(found.length)).indexOf(":");
    const head = colon < 0 ? line : line.slice(0, colon);
    const tokens: MermaidToken[] = [];
    let at = 0;
    for (const found of head.matchAll(pieces)) {
        if (found.index > at) tokens.push({ text: head.slice(at, found.index), kind: "plain" });
        const kind = found[1] ? "type" : found[2] ? "arrow" : "keyword";
        tokens.push({ text: found[0], kind });
        at = found.index + found[0].length;
    }
    if (at < head.length) tokens.push({ text: head.slice(at), kind: "plain" });
    if (colon >= 0) tokens.push({ text: line.slice(colon), kind: "text" });
    return tokens;
}
