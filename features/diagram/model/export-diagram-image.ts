import { renderDiagramImage } from "./copy-selection-image";
import type { DiagramDocument } from "./types";

export type DiagramImageFormat = "png" | "svg" | "pdf";

const encoder = new TextEncoder();

/** Builds a one-page PDF whose page is exactly the size of the given JPEG. */
export function createJpegPdf(jpeg: Uint8Array, width: number, height: number): Blob {
    // Image pixels are drawn at 96 dpi, so one pixel is 0.75 point.
    const pageWidth = Math.round(width * 0.75 * 100) / 100;
    const pageHeight = Math.round(height * 0.75 * 100) / 100;
    const content = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im0 Do Q`;
    const parts: (string | Uint8Array)[] = [];
    const offsets: number[] = [];
    let length = 0;
    const push = (part: string | Uint8Array) => {
        const bytes = typeof part === "string" ? encoder.encode(part) : part;
        parts.push(bytes);
        length += bytes.length;
    };
    const object = (id: number, body: string | (string | Uint8Array)[]) => {
        offsets[id] = length;
        push(`${id} 0 obj\n`);
        for (const part of Array.isArray(body) ? body : [body]) push(part);
        push("\nendobj\n");
    };

    push("%PDF-1.4\n");
    object(1, "<< /Type /Catalog /Pages 2 0 R >>");
    object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    object(
        3,
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
    );
    object(4, [
        `<< /Type /XObject /Subtype /Image /Width ${width * 2} /Height ${height * 2} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
        jpeg,
        "\nendstream",
    ]);
    object(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);

    const xref = length;
    push(`xref\n0 6\n0000000000 65535 f \n`);
    for (let id = 1; id <= 5; id += 1) push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
    push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);

    return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

function download(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}

/** Exports the whole diagram as a PNG, SVG or PDF file named after `filename`. */
export async function exportDiagramImage(
    document: Pick<DiagramDocument, "nodes" | "edges">,
    format: DiagramImageFormat,
    filename: string,
) {
    const nodeIds = document.nodes.map((node) => node.id);
    const edgeIds = document.edges.map((edge) => edge.id);

    if (format === "pdf") {
        const { blob, width, height } = await renderDiagramImage(nodeIds, edgeIds, "jpeg", {
            background: true,
            embedFonts: true,
        });
        const jpeg = new Uint8Array(await blob.arrayBuffer());
        download(createJpegPdf(jpeg, width, height), `${filename}.pdf`);
        return;
    }

    const { blob } = await renderDiagramImage(nodeIds, edgeIds, format, {
        background: true,
        embedFonts: true,
    });
    download(blob, `${filename}.${format}`);
}
