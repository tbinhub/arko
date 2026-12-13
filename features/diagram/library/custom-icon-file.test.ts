import { describe, expect, it } from "vitest";
import { readCustomIconFile, readCustomIconSvg, sanitizeCustomIconSvg } from "./custom-icon-file";

describe("custom icon files", () => {
    it("sanitizes active SVG content", () => {
        const sanitized = sanitizeCustomIconSvg(`
            <svg xmlns="http://www.w3.org/2000/svg" onclick="alert(1)">
                <script>alert(1)</script>
                <foreignObject><div>unsafe</div></foreignObject>
                <path d="M0 0h10v10z" fill="#2563eb" />
            </svg>
        `);

        expect(sanitized).toContain("#2563eb");
        expect(sanitized).not.toMatch(/script|foreignObject|onclick/);
    });

    it("reads SVG icons and derives a friendly name", async () => {
        const icon = await readCustomIconFile(
            new File(
                ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" />'],
                "payment_service.svg",
                { type: "image/svg+xml" },
            ),
        );

        expect(icon).toMatchObject({ name: "Payment service", mimeType: "image/svg+xml" });
        expect(icon.dataUrl).toMatch(/^data:image\/svg\+xml;base64,/);
    });

    it("reads pasted SVG markup with a supplied name", async () => {
        const icon = await readCustomIconSvg(
            "icon",
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" />',
        );

        expect(icon).toMatchObject({ name: "icon", mimeType: "image/svg+xml" });
        expect(icon.dataUrl).toMatch(/^data:image\/svg\+xml;base64,/);
    });

    it("rejects unsupported or disguised files", async () => {
        await expect(
            readCustomIconFile(new File(["text"], "icon.txt", { type: "text/plain" })),
        ).rejects.toThrow(/SVG, PNG, JPEG, or WebP/);
        await expect(
            readCustomIconFile(new File(["not a png"], "icon.png", { type: "image/png" })),
        ).rejects.toThrow(/valid image/);
    });
});
