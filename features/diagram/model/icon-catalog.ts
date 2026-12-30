import {
    componentIconGroups,
    componentIconNames,
    getComponentIconLabel,
    isComponentIconName,
    type ComponentIconName,
} from "@/features/diagram/nodes/component/component-node-icons";

export type IconResolution =
    | { ok: true; name: ComponentIconName }
    | { ok: false; reason: "unknown" | "ambiguous"; suggestions: ComponentIconName[] };

type Entry = {
    name: ComponentIconName;
    // Name without the provider prefix in lower case
    tail: string;
    // Label lower case
    label: string;
    // Name and label split into words
    words: Set<string>;
    // Part of a whole icon pack rather than the library
    extra: boolean;
};

export const extraIconGroupIds = ["lucide-more", "tabler-more"];

function toKey(value: string) {
    return value
        .trim()
        .toLowerCase()
        .replace(/[\s_/]+/g, "-");
}

function toWords(value: string) {
    return value
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
}

// Short names that people and agents use for an icon
// Only icons that are not tied to one cloud provider are accepted silently
const safeAliases: Record<string, ComponentIconName> = {
    postgres: "data:postgresql",
    pg: "data:postgresql",
    mongo: "data:mongodb",
    mssql: "data:sql-server",
    k8s: "ops:kubernetes",
    node: "dev:nodejs",
    "node-js": "dev:nodejs",
    golang: "dev:go",
    js: "dev:javascript",
    ts: "dev:typescript",
    next: "dev:nextjs",
    "next-js": "dev:nextjs",
    spring: "dev:spring-boot",
    rails: "dev:rails",
    "c-sharp": "dev:dotnet",
    dotnet: "dev:dotnet",
    gha: "ops:github-actions",
    argo: "ops:argocd",
    es: "data:elasticsearch",
    elk: "data:elasticsearch",
    spark: "data:apache-spark",
    hadoop: "data:apache-hadoop",
    flink: "data:apache-flink",
    pulsar: "data:apache-pulsar",
    cassandra: "data:cassandra",
    zookeeper: "data:zookeeper",
    gpt: "ai:openai",
    chatgpt: "ai:openai",
    hf: "ai:hugging-face",
};

// Words that point to the same thing so a search still finds the right icons
const synonyms: Record<string, string[]> = {
    alb: ["elastic", "load", "balancing"],
    nlb: ["elastic", "load", "balancing"],
    elb: ["elastic", "load", "balancing"],
    lb: ["load", "balancing", "balancer"],
    balancer: ["load", "balancing"],
    postgres: ["postgresql"],
    pg: ["postgresql"],
    mongo: ["mongodb"],
    k8s: ["kubernetes"],
    node: ["nodejs"],
    js: ["javascript"],
    ts: ["typescript"],
    cdn: ["cloudfront", "cdn"],
    dns: ["route", "dns"],
    queue: ["sqs", "rabbitmq", "queue"],
    topic: ["sns", "pub", "sub", "kafka"],
    pubsub: ["pub", "sub", "sns"],
    function: ["lambda", "functions"],
    serverless: ["lambda", "functions", "fargate"],
    container: ["docker", "ecs", "container"],
    cache: ["redis", "elasticache", "memcached", "memorystore"],
    bucket: ["s3", "storage"],
    objectstorage: ["s3", "storage"],
    blob: ["storage"],
    database: ["rds", "sql", "database"],
    sql: ["rds", "sql", "postgresql", "mysql"],
    nosql: ["dynamodb", "mongodb", "cosmos", "firestore"],
    auth: ["cognito", "keycloak", "auth0", "identity", "iam"],
    secret: ["secrets", "vault", "secret"],
    monitoring: ["cloudwatch", "prometheus", "grafana", "datadog", "monitoring"],
    logging: ["logging", "logs", "cloudwatch", "loki"],
    firewall: ["waf", "firewall", "armor"],
    waf: ["waf", "armor", "firewall"],
    gateway: ["gateway", "api"],
    stream: ["kinesis", "kafka", "stream", "dataflow"],
    warehouse: ["redshift", "bigquery", "snowflake"],
    llm: ["language", "model", "openai", "anthropic"],
    vector: ["vector", "qdrant", "milvus"],
};

let entriesCache: Entry[] | null = null;

function entries() {
    entriesCache ??= componentIconNames.map((name) => {
        const label = getComponentIconLabel(name);
        const tail = name.includes(":") ? name.slice(name.indexOf(":") + 1) : name;
        return {
            name,
            tail: tail.toLowerCase(),
            label: toKey(label),
            words: new Set([...toWords(name), ...toWords(label)]),
            extra: /^(lc|tb):/.test(name),
        };
    });
    return entriesCache;
}

function distance(a: string, b: string) {
    if (a === b) return 0;
    if (!a.length || !b.length) return Math.max(a.length, b.length);
    let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
        const current = [i];
        for (let j = 1; j <= b.length; j += 1) {
            current[j] = Math.min(
                previous[j] + 1,
                current[j - 1] + 1,
                previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
            );
        }
        previous = current;
    }
    return previous[b.length];
}

// The icon names that look most like the text with the best first
export function suggestIcons(text: string, limit = 5): ComponentIconName[] {
    const key = toKey(text);
    const queryWords = toWords(text).flatMap((word) => [word, ...(synonyms[word] ?? [])]);
    if (!key) return [];
    const scored = entries().map((entry) => {
        let score = 0;
        const bare = key.includes(":") ? key.slice(key.indexOf(":") + 1) : key;
        if (entry.tail === bare || entry.label === bare) score += 100;
        if (entry.tail.includes(bare) || entry.label.includes(bare)) score += 40;
        if (bare.length > 2 && (bare.includes(entry.tail) || bare.includes(entry.label))) {
            score += 25;
        }
        for (const word of queryWords) {
            if (entry.words.has(word)) score += 12;
            else if (word.length > 3 && [...entry.words].some((w) => w.startsWith(word))) {
                score += 6;
            }
        }
        // A typo still lands close to the real name
        const nearest = Math.min(distance(bare, entry.tail), distance(bare, entry.label));
        const similarity = 1 - nearest / Math.max(bare.length, entry.tail.length, 1);
        if (similarity >= 0.6) score += Math.round(similarity * 40);
        // A provider prefix is a hint for the same family
        const provider = key.includes(":") ? key.slice(0, key.indexOf(":")) : "";
        if (provider && entry.name.startsWith(`${provider}:`)) score += 8;
        return { entry, score };
    });
    return scored
        .filter(({ score }) => score >= 12)
        .sort(
            (a, b) =>
                // Library icons come first because pack icons are only a fallback
                Number(a.entry.extra) - Number(b.entry.extra) ||
                b.score - a.score ||
                a.entry.name.localeCompare(b.entry.name),
        )
        .slice(0, limit)
        .map(({ entry }) => entry.name);
}

// Finds the icon an agent meant
// An exact name always wins
// Otherwise letter case and spaces do not matter
// The library style such as aws ecs and a missing provider prefix are accepted
// The label shown in the library is accepted too
// Each of these must match exactly one icon
export function resolveIconName(input: string): IconResolution {
    if (isComponentIconName(input)) return { ok: true, name: input };
    const key = toKey(input);
    if (!key) return { ok: false, reason: "unknown", suggestions: [] };
    if (isComponentIconName(key)) return { ok: true, name: key };

    const alias = safeAliases[key];
    if (alias) return { ok: true, name: alias };

    // A pack icon is only used when its full name is given
    const all = entries().filter((entry) => !entry.extra);
    const tries: ((entry: Entry) => boolean)[] = [];
    const dash = key.indexOf("-");
    if (dash > 0) {
        const spelled = `${key.slice(0, dash)}:${key.slice(dash + 1)}`;
        if (isComponentIconName(spelled)) return { ok: true, name: spelled };
    }
    if (key.includes(":")) {
        const tail = key.slice(key.indexOf(":") + 1);
        const provider = key.slice(0, key.indexOf(":"));
        tries.push((entry) => entry.name.startsWith(`${provider}:`) && entry.label === tail);
    }
    // Without a prefix a cloud icon is never picked silently because aws and gcp share names
    const notCloud = (entry: Entry) => !/^(aws|gcp):/.test(entry.name);
    tries.push((entry) => notCloud(entry) && entry.label === key);
    tries.push((entry) => notCloud(entry) && entry.tail === key);
    for (const test of tries) {
        const found = all.filter(test);
        if (found.length === 1) return { ok: true, name: found[0].name };
        if (found.length > 1) {
            return { ok: false, reason: "ambiguous", suggestions: found.map((e) => e.name) };
        }
    }
    return { ok: false, reason: "unknown", suggestions: suggestIcons(input) };
}

export type IconCatalogGroup = {
    id: string;
    label: string;
    icons: { name: ComponentIconName; label: string }[];
};

// Every icon an agent may use grouped like the library
export function getIconCatalog(): IconCatalogGroup[] {
    return componentIconGroups.map((group) => ({
        id: group.id,
        label: group.label,
        icons: group.names.map((name) => ({ name, label: getComponentIconLabel(name) })),
    }));
}
