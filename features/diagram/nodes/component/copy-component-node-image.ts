import { toBlob, toSvg } from "html-to-image";

type ComponentNodeImageFormat = "png" | "svg";

function findComponentNodeElement(nodeId: string): HTMLElement | null {
    return (
        [...document.querySelectorAll<HTMLElement>("[data-component-node-id]")].find(
            (element) => element.dataset.componentNodeId === nodeId,
        ) ?? null
    );
}

function includeExportElement(node: HTMLElement): boolean {
    return !(
        node instanceof Element &&
        node.matches("[data-node-export-exclude], .react-flow__handle, .react-flow__resize-control")
    );
}

export async function copyComponentNodeImage(
    nodeId: string,
    format: ComponentNodeImageFormat,
): Promise<void> {
    const element = findComponentNodeElement(nodeId);
    if (!element) throw new Error("The component is no longer available.");
    if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
        throw new Error("Image clipboard access is not supported by this browser.");
    }

    const options = {
        cacheBust: true,
        filter: includeExportElement,
        pixelRatio: 2,
        skipFonts: true,
    } as const;

    if (format === "png") {
        const blob = await toBlob(element, options);
        if (!blob) throw new Error("The component image could not be generated.");
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        return;
    }

    const dataUrl = await toSvg(element, options);
    const svg = await fetch(dataUrl).then((response) => response.text());
    await navigator.clipboard.writeText(svg);
}
