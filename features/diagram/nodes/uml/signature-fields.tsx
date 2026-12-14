import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Signature } from "./signature";

export function SignatureFields({
    value,
    method,
    onChange,
}: {
    value: Signature;
    method: boolean;
    onChange: (value: Signature) => void;
}) {
    function field(
        key: Exclude<keyof Signature, "parameters">,
        label: string,
        placeholder: string,
    ) {
        return (
            <label className="grid gap-1.5 text-xs">
                {label}
                <Input
                    className="font-mono text-xs"
                    placeholder={placeholder}
                    value={value[key]}
                    onChange={(e) => onChange({ ...value, [key]: e.target.value })}
                />
            </label>
        );
    }
    return (
        <>
            {field("name", method ? "Method name" : "Field name", method ? "find" : "id")}
            {method ? (
                <>
                    <div className="grid grid-cols-2 gap-2">
                        {field("generics", "Generic types", "T, K")}
                        {field("returnType", "Return type", "List<T>")}
                    </div>
                    {value.parameters.map((p, i) => (
                        <div key={i} className="grid gap-2 rounded-md border p-2">
                            <div className="flex items-center justify-between text-xs">
                                Parameter {i + 1}
                                <Button
                                    type="button"
                                    size="icon-xs"
                                    variant="ghost"
                                    aria-label={"Remove parameter " + (i + 1)}
                                    onClick={() =>
                                        onChange({
                                            ...value,
                                            parameters: value.parameters.filter((_, j) => i !== j),
                                        })
                                    }
                                >
                                    <X />
                                </Button>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {(["name", "type", "defaultValue"] as const).map((key) => (
                                    <Input
                                        key={key}
                                        className={key === "defaultValue" ? "col-span-2" : ""}
                                        aria-label={"Parameter " + (i + 1) + " " + key}
                                        placeholder={
                                            key === "defaultValue"
                                                ? "Default value"
                                                : key === "name"
                                                  ? "Name"
                                                  : "Type"
                                        }
                                        value={p[key]}
                                        onChange={(e) =>
                                            onChange({
                                                ...value,
                                                parameters: value.parameters.map((v, j) =>
                                                    i === j ? { ...v, [key]: e.target.value } : v,
                                                ),
                                            })
                                        }
                                    />
                                ))}
                            </div>
                        </div>
                    ))}
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                            onChange({
                                ...value,
                                parameters: [
                                    ...value.parameters,
                                    { name: "", type: "", defaultValue: "" },
                                ],
                            })
                        }
                    >
                        <Plus />
                        Add parameter
                    </Button>
                </>
            ) : (
                <>
                    {field("type", "Field type", "string")}
                    {field("defaultValue", "Default value", "Optional")}
                </>
            )}
        </>
    );
}
