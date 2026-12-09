import { toBlob, toSvg } from "html-to-image";

export type SelectionImageFormat = "png" | "svg";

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
 * Renders the given nodes (and the edges between them) to an image on the clipboard.
 * Works on the live React Flow viewport, so groups, their children and edges come out as drawn.
 */
export async function copySelectionImage(
    nodeIds: readonly string[],
    edgeIds: readonly string[],
    format: SelectionImageFormat,
): Promise<void> {
    if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
        throw new Error("Image clipboard access is not supported by this browser.");
    }

    const viewport = document.querySelector<HTMLElement>(".arko-canvas .react-flow__viewport");
    if (!viewport) throw new Error("The canvas is not available.");

    const nodeIdSet = new Set(nodeIds);
    const edgeIdSet = new Set(edgeIds);
    const nodeElements = [...viewport.querySelectorAll<HTMLElement>(".react-flow__node")].filter(
        (element) => nodeIdSet.has(element.dataset.id ?? ""),
    );
    if (nodeElements.length === 0) throw new Error("Nothing to copy.");
    const edgeElements = [...viewport.querySelectorAll<Element>(".react-flow__edge")].filter(
        (element) => edgeIdSet.has(element.getAttribute("data-id") ?? ""),
    );

    const scale = getViewportScale(viewport);
    const bounds = unionRects(
        [...nodeElements, ...edgeElements],
        viewport.getBoundingClientRect(),
        scale,
    );
    const width = Math.ceil(bounds.maxX - bounds.minX + padding * 2);
    const height = Math.ceil(bounds.maxY - bounds.minY + padding * 2);

    const options = {
        cacheBust: true,
        pixelRatio: 2,
        skipFonts: true,
        width,
        height,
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
        const blob = await toBlob(viewport, options);
        if (!blob) throw new Error("The image could not be generated.");
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        return;
    }

    const dataUrl = await toSvg(viewport, options);
    const svg = await fetch(dataUrl).then((response) => response.text());
    await navigator.clipboard.writeText(svg);
}
