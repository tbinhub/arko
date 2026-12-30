import { toBlob, toJpeg, toSvg } from "html-to-image";
import { logosReady } from "@/features/diagram/nodes/component/component-logo-store";

export type SelectionImageFormat = "png" | "svg";
export type RenderedImage = { width: number; height: number; blob: Blob };

const padding = 16;
const excludedSelector = [
    "[data-node-export-exclude]",
    "[data-edge-segment-handle]",
    ".react-flow__handle",
    ".react-flow__resize-control",
    ".react-flow__edgeupdater",
    ".react-flow__edge-interaction",
    ".react-flow__viewport-portal",
].join(",");

function isExcluded(element: Element) {
    return element.matches(excludedSelector);
}

function getViewportScale(viewport: HTMLElement) {
    const { a } = new DOMMatrixReadOnly(getComputedStyle(viewport).transform);
    return a || 1;
}

/** Union of the element and everything it draws (group titles sit outside the node box). */
function unionRects(elements: Element[], viewportRect: DOMRect, scale: number) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    const add = (element: Element) => {
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;
        minX = Math.min(minX, (rect.left - viewportRect.left) / scale);
        minY = Math.min(minY, (rect.top - viewportRect.top) / scale);
        maxX = Math.max(maxX, (rect.right - viewportRect.left) / scale);
        maxY = Math.max(maxY, (rect.bottom - viewportRect.top) / scale);
    };

    for (const element of elements) {
        add(element);
        for (const child of element.querySelectorAll("*")) {
            if (!isExcluded(child) && !child.closest(excludedSelector)) add(child);
        }
    }

    return { minX, minY, maxX, maxY };
}

/**
 * Renders the given nodes (and the edges between them) from the live React Flow viewport, so
 * groups, their children and edges come out as drawn. Raster formats get the canvas background.
 */
export async function renderDiagramImage(
    nodeIds: readonly string[],
    edgeIds: readonly string[],
    format: SelectionImageFormat | "jpeg",
    options: { background?: boolean; pixelRatio?: number; embedFonts?: boolean } = {},
): Promise<RenderedImage> {
    await logosReady();
    const viewport = document.querySelector<HTMLElement>(".arko-canvas .react-flow__viewport");
    if (!viewport) throw new Error("The canvas is not available.");

    const nodeIdSet = new Set(nodeIds);
    const edgeIdSet = new Set(edgeIds);
    const nodeElements = [...viewport.querySelectorAll<HTMLElement>(".react-flow__node")].filter(
        (element) => nodeIdSet.has(element.dataset.id ?? ""),
    );
    if (nodeElements.length === 0) throw new Error("Nothing to export.");
    const edgeElements = [...viewport.querySelectorAll<Element>(".react-flow__edge")].filter(
        (element) => edgeIdSet.has(element.getAttribute("data-id") ?? ""),
    );

    // A sequence sizes its boxes for the app font and another font would cut the names
    const embedFonts =
        options.embedFonts ??
        nodeElements.some((element) => element.classList.contains("react-flow__node-sequence"));
    const scale = getViewportScale(viewport);
    const bounds = unionRects(
        [...nodeElements, ...edgeElements],
        viewport.getBoundingClientRect(),
        scale,
    );
    const width = Math.ceil(bounds.maxX - bounds.minX + padding * 2);
    const height = Math.ceil(bounds.maxY - bounds.minY + padding * 2);
    // Exports get a solid page: white in the light theme, black in the dark theme.
    const backgroundColor = options.background
        ? document.documentElement.classList.contains("dark")
            ? "#000000"
            : "#ffffff"
        : undefined;

    const renderOptions = {
        cacheBust: true,
        pixelRatio: options.pixelRatio ?? 2,
        skipFonts: !embedFonts,
        width,
        height,
        ...(backgroundColor ? { backgroundColor } : {}),
        style: {
            width: `${width}px`,
            height: `${height}px`,
            transform: `translate(${padding - bounds.minX}px, ${padding - bounds.minY}px) scale(1)`,
        },
        filter: (node: HTMLElement) => {
            if (!(node instanceof Element)) return true;
            if (isExcluded(node)) return false;
            if (node.matches(".react-flow__node")) {
                return nodeIdSet.has(node.getAttribute("data-id") ?? "");
            }
            if (node.matches(".react-flow__edge")) {
                return edgeIdSet.has(node.getAttribute("data-id") ?? "");
            }
            return true;
        },
    };

    if (format === "png") {
        const blob = await toBlob(viewport, renderOptions);
        if (!blob) throw new Error("The image could not be generated.");
        return { width, height, blob };
    }
    if (format === "jpeg") {
        const dataUrl = await toJpeg(viewport, { ...renderOptions, quality: 0.95 });
        return { width, height, blob: await fetch(dataUrl).then((response) => response.blob()) };
    }

    const dataUrl = await toSvg(viewport, renderOptions);
    return { width, height, blob: await fetch(dataUrl).then((response) => response.blob()) };
}

/** Renders the given nodes (and the edges between them) to an image on the clipboard. */
export async function copySelectionImage(
    nodeIds: readonly string[],
    edgeIds: readonly string[],
    format: SelectionImageFormat,
): Promise<void> {
    if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
        throw new Error("Image clipboard access is not supported by this browser.");
    }

    const { blob } = await renderDiagramImage(nodeIds, edgeIds, format);
    if (format === "png") {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        return;
    }
    await navigator.clipboard.writeText(await blob.text());
}
