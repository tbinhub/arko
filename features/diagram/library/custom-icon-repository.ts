import { arkoDatabase } from "@/features/projects/lib/arko-database";
import { readCustomIconFile, readCustomIconSvg } from "./custom-icon-file";
import type { CustomIconAsset, CustomIconRecord } from "./custom-icon.types";

async function saveCustomIcon(asset: CustomIconAsset): Promise<CustomIconRecord> {
    const record: CustomIconRecord = {
        ...asset,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
    };
    await arkoDatabase.customIcons.add(record);
    return record;
}

export async function importCustomIcon(file: File): Promise<CustomIconRecord> {
    return saveCustomIcon(await readCustomIconFile(file));
}

export async function importCustomSvg(name: string, source: string): Promise<CustomIconRecord> {
    return saveCustomIcon(await readCustomIconSvg(name, source));
}

export function getCustomIcons() {
    return arkoDatabase.customIcons.orderBy("createdAt").reverse().toArray();
}
