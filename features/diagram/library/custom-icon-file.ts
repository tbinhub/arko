import {
    CUSTOM_ICON_MAX_DATA_URL_LENGTH,
    CUSTOM_ICON_MAX_FILE_BYTES,
    customIconMimeTypes,
    type CustomIconAsset,
    type CustomIconMimeType,
} from "./custom-icon.types";

const extensionMimeTypes: Record<string, CustomIconMimeType> = {
    svg: "image/svg+xml",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
};

function resolveMimeType(file: File): CustomIconMimeType | null {
    if (customIconMimeTypes.includes(file.type as CustomIconMimeType)) {
        return file.type as CustomIconMimeType;
    }
    return extensionMimeTypes[file.name.split(".").pop()?.toLowerCase() ?? ""] ?? null;
}

function iconNameFromFile(fileName: string) {
    const name = fileName
        .replace(/\.[^.]+$/, "")
        .replace(/[_-]+/g, " ")
        .trim();
    const normalized = name || "Custom icon";
    return `${normalized.charAt(0).toUpperCase()}${normalized.slice(1)}`.slice(0, 80);
}

function normalizeIconName(name: string) {
    const normalized = name.trim().replace(/\s+/g, " ");
    if (!normalized) throw new Error("Enter a name for the icon.");
    return normalized.slice(0, 80);
}

function blobToDataUrl(blob: Blob) {
    return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("The icon could not be read."));
        reader.readAsDataURL(blob);
    });
}

function hasRasterSignature(
    bytes: Uint8Array,
    mimeType: Exclude<CustomIconMimeType, "image/svg+xml">,
) {
    if (mimeType === "image/png") {
        return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
            (value, index) => bytes[index] === value,
        );
    }
    if (mimeType === "image/jpeg") {
        return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    return (
        String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
        String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
    );
}

export function sanitizeCustomIconSvg(source: string) {
    const document = new DOMParser().parseFromString(source, "image/svg+xml");
    const root = document.documentElement;
    if (root.localName !== "svg" || document.querySelector("parsererror")) {
        throw new Error("This file is not a valid SVG icon.");
    }

    document
        .querySelectorAll("script, foreignObject, iframe, object, embed, audio, video, canvas")
        .forEach((element) => element.remove());
    document.querySelectorAll("*").forEach((element) => {
        for (const attribute of [...element.attributes]) {
            const name = attribute.name.toLowerCase();
            const value = attribute.value.trim().toLowerCase();
            if (
                name.startsWith("on") ||
                ((name === "href" || name === "xlink:href") &&
                    /^(javascript:|https?:|\/\/|data:text\/html)/.test(value))
            ) {
                element.removeAttribute(attribute.name);
            }
        }
    });

    return new XMLSerializer().serializeToString(root);
}

export async function readCustomIconSvg(name: string, source: string): Promise<CustomIconAsset> {
    const size = new Blob([source]).size;
    if (size === 0) throw new Error("Use SVG markup before adding the icon.");
    if (size > CUSTOM_ICON_MAX_FILE_BYTES) {
        throw new Error("Icons must be 1 MB or smaller.");
    }

    const mimeType = "image/svg+xml";
    const sanitized = sanitizeCustomIconSvg(source);
    const dataUrl = await blobToDataUrl(new Blob([sanitized], { type: mimeType }));
    if (dataUrl.length > CUSTOM_ICON_MAX_DATA_URL_LENGTH) {
        throw new Error("The processed icon is too large.");
    }

    return { name: normalizeIconName(name), mimeType, dataUrl };
}

export async function readCustomIconFile(file: File): Promise<CustomIconAsset> {
    if (file.size === 0) throw new Error("The selected icon is empty.");
    if (file.size > CUSTOM_ICON_MAX_FILE_BYTES) {
        throw new Error("Icons must be 1 MB or smaller.");
    }

    const mimeType = resolveMimeType(file);
    if (!mimeType) throw new Error("Choose an SVG, PNG, JPEG, or WebP image.");

    let dataUrl: string;
    if (mimeType === "image/svg+xml") {
        return readCustomIconSvg(iconNameFromFile(file.name), await file.text());
    } else {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (!hasRasterSignature(bytes, mimeType)) {
            throw new Error("The selected file does not contain a valid image.");
        }
        dataUrl = await blobToDataUrl(new Blob([bytes], { type: mimeType }));
    }

    if (dataUrl.length > CUSTOM_ICON_MAX_DATA_URL_LENGTH) {
        throw new Error("The processed icon is too large.");
    }
    return { name: iconNameFromFile(file.name), mimeType, dataUrl };
}
