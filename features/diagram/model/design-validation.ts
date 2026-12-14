import { isUniqueSet } from "../nodes/erd/table-relationship";
import type { ForeignKey } from "../nodes/erd/constraints";
import type { DbTable } from "../nodes/erd/table-model";

function sqlType(type: string) {
    return type
        .toLowerCase()
        .replace(/\s/g, "")
        .replace(/^(int|serial|int4)$/, "integer")
        .replace(/^(bigserial|int8)$/, "bigint");
}
export function validateForeignKey(
    key: ForeignKey,
    source: DbTable,
    target: DbTable,
    self: boolean,
) {
    const errors: string[] = [];
    const owner = key.owner,
        ref = owner === "source" ? "target" : "source";
    const local = owner === "source" ? source : target,
        remote = owner === "source" ? target : source;
    const name = key.name?.trim() || "Foreign key";

    const targets = key.pairs.map((p) => p[ref]);
    if (
        !key.pairs.length ||
        new Set(targets).size !== targets.length ||
        new Set(key.pairs.map((p) => p[owner])).size !== targets.length
    )
        errors.push(name + " needs distinct column pairs.");
    if (!isUniqueSet(remote, targets, true))
        errors.push(name + " must reference a primary or unique key.");
    for (const pair of key.pairs) {
        const a = local.columns.find((c) => c.id === pair[owner]),
            b = remote.columns.find((c) => c.id === pair[ref]);
        if (!a || !b) {
            errors.push(name + " refers to a missing column.");
            continue;
        }

        if (self && a.id === b.id) errors.push(name + " references the same column.");
        if (sqlType(a.type) !== sqlType(b.type))
            errors.push(a.name + " and " + b.name + " have different types.");
        const actions = [key.onUpdate, key.onDelete];
        if (
            actions.includes("Set null") &&
            (a.primaryKey || a.notNull || a.generation === "identity")
        )
            errors.push(a.name + " cannot be set to null.");
        if (actions.includes("Set default") && !a.defaultValue)
            errors.push(a.name + " has no explicit default.");
    }

    return [...new Set(errors)];
}
