export const customIconMimeTypes = [
    "image/svg+xml",
    "image/png",
    "image/jpeg",
    "image/webp",
] as const;

export const CUSTOM_ICON_MAX_FILE_BYTES = 1024 * 1024;
export const CUSTOM_ICON_MAX_DATA_URL_LENGTH = 1_500_000;

export type CustomIconMimeType = (typeof customIconMimeTypes)[number];

export type CustomIconAsset = {
    name: string;
    mimeType: CustomIconMimeType;
    dataUrl: string;
};

export type CustomIconRecord = CustomIconAsset & {
    id: string;
    createdAt: string;
};
