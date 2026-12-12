import { describe, expect, it } from "vitest";
import { createJpegPdf } from "./export-diagram-image";

describe("createJpegPdf", () => {
    it("wraps a JPEG in a one-page PDF sized to the image", async () => {
        const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
        const text = new TextDecoder("latin1").decode(
            await createJpegPdf(jpeg, 400, 200).arrayBuffer(),
        );

        expect(text.startsWith("%PDF-1.4")).toBe(true);
        expect(text).toContain("/MediaBox [0 0 300 150]");
        expect(text).toContain("/Filter /DCTDecode /Length 4");
        expect(text.trimEnd().endsWith("%%EOF")).toBe(true);

        // every cross-reference offset points at the start of its object
        const xref = Number(/startxref\n(\d+)/.exec(text)![1]);
        expect(text.slice(xref, xref + 4)).toBe("xref");
        const offsets = [...text.slice(xref).matchAll(/(\d{10}) 00000 n/g)].map((m) =>
            Number(m[1]),
        );
        offsets.forEach((offset, index) =>
            expect(text.slice(offset).startsWith(`${index + 1} 0 obj`)).toBe(true),
        );
    });
});
