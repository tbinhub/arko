export function moveRow<T>(rows: T[], from: number, to: number) {
    if (from === to || from < 0 || from >= rows.length || to < 0 || to >= rows.length) return rows;
    const next = rows.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
}
