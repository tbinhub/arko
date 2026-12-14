import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DbTable } from "../nodes/erd/table-model";
export function columnOptions(table: DbTable) {
    return table.columns.map((c) => ({ value: c.id, label: c.name }));
}
export function RemoveButton({ label, remove }: { label: string; remove: () => void }) {
    return (
        <Button
            variant="ghost"
            size="icon-lg"
            aria-label={label}
            onClick={remove}
            className="shrink-0 text-muted-foreground hover:text-destructive"
        >
            <Trash2 />
        </Button>
    );
}
