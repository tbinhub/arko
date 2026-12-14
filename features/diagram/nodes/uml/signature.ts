export type Parameter = { name: string; type: string; defaultValue: string };
export type Signature = Parameter & {
    parameters: Parameter[];
    generics: string;
    returnType: string;
};

// Ignore separators in nested generics, calls and quoted defaults.
export function splitList(text: string, separator = ",") {
    const result: string[] = [];
    let depth = 0,
        start = 0,
        quote = "";
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quote) {
            if (c === "\\") i++;
            else if (c === quote) quote = "";
            continue;
        }
        if (c === "'" || c === '"') {
            quote = c;
            continue;
        }
        if ("(<[{".includes(c)) depth++;
        else if (")>]}".includes(c)) depth = Math.max(0, depth - 1);
        else if (c === separator && !depth) {
            result.push(text.slice(start, i).trim());
            start = i + 1;
        }
    }
    result.push(text.slice(start).trim());
    return result;
}
function parameter(text: string): Parameter {
    const [decl, ...rest] = splitList(text, "=");
    const [name, ...type] = splitList(decl, ":");
    return { name, type: type.join(":"), defaultValue: rest.join("=") };
}
export function parseSignature(text: string, method: boolean): Signature {
    const open = method ? text.indexOf("(") : -1,
        close = text.lastIndexOf(")");
    const head = open < 0 ? text : text.slice(0, open);
    const generics = method ? (head.match(/<(.+)>\s*$/)?.[1] ?? "") : "";
    const args = open < 0 ? "" : text.slice(open + 1, close > open ? close : undefined);
    return {
        ...parameter(generics ? head.slice(0, head.indexOf("<")) : head),
        generics,
        parameters: args.trim() ? splitList(args).map(parameter) : [],
        returnType:
            open >= 0 && close > open
                ? text
                      .slice(close + 1)
                      .replace(/^\s*:\s*/, "")
                      .trim()
                : "",
    };
}
function formatParameter(p: Parameter) {
    return (
        p.name.trim() +
        (p.type.trim() ? ": " + p.type.trim() : "") +
        (p.defaultValue.trim() ? " = " + p.defaultValue.trim() : "")
    );
}
export function serializeSignature(s: Signature, method: boolean) {
    if (!method) return formatParameter(s);
    return (
        s.name.trim() +
        (s.generics.trim() ? "<" + s.generics.trim() + ">" : "") +
        "(" +
        s.parameters.map(formatParameter).join(", ") +
        ")" +
        (s.returnType.trim() ? ": " + s.returnType.trim() : "")
    );
}
