import { Link2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { ConnectionEdge } from "../edges/connection/connection-edge.types";
import { actions, type ForeignKey } from "../nodes/erd/constraints";
import { inferForeignKey } from "../nodes/erd/table-relationship";
import { useDiagramStore } from "../store/diagram-store-provider";
import { validateForeignKey } from "../model/design-validation";
import {
    InspectorSection,
    InspectorSelect,
    inspectorSwitchClassName,
} from "./editor-inspector-controls";
import { columnOptions, RemoveButton } from "./constraint-controls";

export function ForeignKeySettings({
    edge,
    onChange,
}: {
    edge: ConnectionEdge;
    onChange: (key: ForeignKey) => void;
}) {
    const nodes = useDiagramStore((s) => s.document.nodes);
    const a = nodes.find((n) => n.id === edge.source),
        b = nodes.find((n) => n.id === edge.target);
    if (a?.type !== "component" || b?.type !== "component" || !a.data.dbTable || !b.data.dbTable)
        return null;
    const source = a.data.dbTable,
        target = b.data.dbTable;
    const key = edge.data.foreignKey ?? inferForeignKey(source, target, edge);
    const options = { source: columnOptions(source), target: columnOptions(target) };
    const available = (side: "source" | "target") =>
        options[side].find((o) => !key?.pairs.some((p) => p[side] === o.value))?.value;
    const left = available("source"),
        right = available("target");
    return (
        <InspectorSection value="foreign" title="Foreign key" icon={Link2}>
            {key && (
                <>
                    <Input
                        aria-label="Foreign key name"
                        placeholder="Constraint name (optional)"
                        value={key.name ?? ""}
                        onChange={(e) => onChange({ ...key, name: e.target.value })}
                    />
                    <InspectorSelect
                        label="Foreign key belongs to"
                        ariaLabel="Foreign key owner"
                        value={key.owner}
                        options={[
                            { value: "source", label: "Start · " + a.data.title },
                            { value: "target", label: "End · " + b.data.title },
                        ]}
                        onValueChange={(owner) =>
                            onChange({ ...key, owner: owner === "source" ? "source" : "target" })
                        }
                    />
                    {key.pairs.map((pair, i) => (
                        <div key={i} className="flex items-end gap-2">
                            {(["source", "target"] as const).map((side) => (
                                <div key={side} className="min-w-0 flex-1">
                                    <InspectorSelect
                                        label={side === "source" ? "Start column" : "End column"}
                                        ariaLabel={side + " column " + (i + 1)}
                                        options={options[side]}
                                        value={pair[side]}
                                        onValueChange={(id) =>
                                            onChange({
                                                ...key,
                                                pairs: key.pairs.map((p, j) =>
                                                    i === j ? { ...p, [side]: id } : p,
                                                ),
                                            })
                                        }
                                    />
                                </div>
                            ))}
                            {i > 0 && (
                                <RemoveButton
                                    label="Delete mapping"
                                    remove={() =>
                                        onChange({
                                            ...key,
                                            pairs: key.pairs.filter((_, j) => i !== j),
                                        })
                                    }
                                />
                            )}
                        </div>
                    ))}
                </>
            )}
            <Button
                variant="outline"
                size="lg"
                disabled={!left || !right}
                onClick={() => {
                    if (left && right)
                        onChange({
                            ...(key ?? { owner: "source", automatic: true }),
                            pairs: [...(key?.pairs ?? []), { source: left, target: right }],
                        });
                }}
            >
                <Plus />
                Add mapping
            </Button>
            {key && (
                <>
                    <div className="grid grid-cols-2 gap-2">
                        {(["onDelete", "onUpdate"] as const).map((action) => (
                            <InspectorSelect
                                key={action}
                                label={action === "onDelete" ? "On delete" : "On update"}
                                ariaLabel={action === "onDelete" ? "On delete" : "On update"}
                                options={actions.map((value) => ({ value, label: value }))}
                                value={key[action] ?? actions[0]}
                                onValueChange={(value) => onChange({ ...key, [action]: value })}
                            />
                        ))}
                    </div>
                    <label className="flex items-center justify-between text-xs">
                        Automatic cardinality
                        <Switch
                            className={inspectorSwitchClassName}
                            checked={key.automatic}
                            onCheckedChange={(automatic) => onChange({ ...key, automatic })}
                        />
                    </label>
                </>
            )}
            {key &&
                validateForeignKey(key, source, target, edge.source === edge.target).map(
                    (issue) => (
                        <p
                            key={issue}
                            className="text-xs leading-relaxed text-amber-800 dark:text-amber-300"
                        >
                            {issue}
                        </p>
                    ),
                )}
        </InspectorSection>
    );
}
