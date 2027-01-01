import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

async function enableClipboard(page: Page, browserName: "chromium" | "firefox" | "webkit") {
    if (browserName === "chromium") {
        await page.context().grantPermissions(["clipboard-read", "clipboard-write"], {
            origin: "http://localhost:3000",
        });
        return;
    }

    // Playwright only exposes clipboard permissions in Chromium. Firefox and WebKit still run
    // the complete copy flow against this standards-shaped in-page clipboard implementation.
    await page.addInitScript(() => {
        let clipboardText = "";
        let clipboardItems: ClipboardItem[] = [];

        class TestClipboardItem {
            readonly types: string[];
            private readonly entries: Record<string, Blob>;

            constructor(entries: Record<string, Blob>) {
                this.entries = entries;
                this.types = Object.keys(entries);
            }

            async getType(type: string) {
                const blob = this.entries[type];
                if (!blob) throw new DOMException(`Clipboard type ${type} is unavailable.`);
                return blob;
            }
        }

        Object.defineProperty(globalThis, "ClipboardItem", {
            configurable: true,
            value: TestClipboardItem,
        });
        Object.defineProperty(navigator, "clipboard", {
            configurable: true,
            value: {
                async read() {
                    return clipboardItems;
                },
                async readText() {
                    return clipboardText;
                },
                async write(items: ClipboardItem[]) {
                    clipboardItems = items;
                },
                async writeText(value: string) {
                    clipboardText = value;
                    clipboardItems = [];
                },
            },
        });
    });
}

test("serves the application with security headers", async ({ page }) => {
    const response = await page.goto("/");

    expect(response?.ok()).toBe(true);
    expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("exposes a healthy application status", async ({ request }) => {
    const response = await request.get("/api/health");

    expect(response.ok()).toBe(true);
    await expect(response.json()).resolves.toMatchObject({ status: "ok" });
});

test("exposes application metadata", async ({ page, request }) => {
    await page.goto("/");

    await expect(page).toHaveTitle("Workspace | Arko");
    await expect(page.getByRole("heading", { name: /Visualize systems/ })).toBeVisible();
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        "Create workflows, software architecture, and system diagrams visually.",
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        /\/opengraph-image/,
    );

    const imageResponse = await request.get("/opengraph-image");
    expect(imageResponse.ok()).toBe(true);
    expect(imageResponse.headers()["content-type"]).toContain("image/png");
});

test("previews and uses the microservices template", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Microservices/ }).click();

    await expect(page).toHaveURL("/templates/microservices");
    await expect(page.locator("header").filter({ hasText: "Microservices" })).toBeVisible();
    await expect(page.getByLabel("Microservices template preview")).toBeVisible();
    await expect(page.locator(".react-flow__edge-connection animateMotion")).not.toHaveCount(0);
    const previewNodes = page
        .getByLabel("Microservices template preview")
        .locator(".react-flow__node-component");
    await expect(previewNodes).toHaveCount(12);
    for (let index = 0; index < 12; index += 1) {
        await expect(previewNodes.nth(index)).toBeInViewport();
    }

    await page.getByRole("button", { name: "Use template" }).click();
    await expect(page).toHaveURL(/\/projects\/[^/]+\/diagrams\/[^/]+/);
    // The preview stays hidden in the page so only the editor is searched
    const editor = page.getByRole("application");
    await expect(editor.locator(".react-flow__node-component")).toHaveCount(12);
    await expect(
        editor.locator(".react-flow__node-component").filter({ hasText: "API Gateway" }),
    ).toBeVisible();
    await expect(
        editor.locator(".react-flow__node-component").filter({ hasText: "Event Bus" }),
    ).toBeVisible();
});

test("opens the AWS architecture preview and copies the web application into a project", async ({
    page,
}) => {
    await page.goto("/");
    await page.getByRole("link", { name: /AWS/ }).click();
    await expect(page).toHaveURL("/templates/aws");
    const preview = page.getByLabel("AWS template preview");
    await expect(preview.locator(".react-flow__node-component")).toHaveCount(14);
    await expect(preview.locator(".react-flow__node.draggable")).toHaveCount(0);
    await expect(preview.locator('[data-cloud-icon="aws-ecs"]')).toHaveCount(2);
    await expect(preview.locator('[data-cloud-icon="aws-aurora"]')).toHaveCount(2);
    await page.getByRole("button", { name: "Use template" }).click();
    await expect(page).toHaveURL(/\/projects\/[^/]+\/diagrams\/[^/]+/);
    const editor = page.getByRole("application");
    await expect(editor.locator(".react-flow__node-group")).toHaveCount(3);
    await expect(editor.locator(".react-flow__node-component")).toHaveCount(14);
    await expect(editor.locator(".react-flow__edge")).toHaveCount(15);
});

test("opens the Google Cloud architecture preview and copies the web hosting path into a project", async ({
    page,
}) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Google Cloud/ }).click();
    await expect(page).toHaveURL("/templates/gcp");
    const preview = page.getByLabel("Google Cloud template preview");
    await expect(preview.locator(".react-flow__node-component")).toHaveCount(12);
    await expect(preview.locator(".react-flow__node.draggable")).toHaveCount(0);
    await expect(preview.locator('[data-cloud-icon="gcp-compute-engine"]')).toHaveCount(2);
    await expect(preview.locator('[data-cloud-icon="gcp-cloud-armor"]')).toHaveCount(1);
    await page.getByRole("button", { name: "Use template" }).click();
    await expect(page).toHaveURL(/\/projects\/[^/]+\/diagrams\/[^/]+/);
    const editor = page.getByRole("application");
    await expect(editor.locator(".react-flow__node-component")).toHaveCount(12);
    await expect(editor.locator(".react-flow__edge")).toHaveCount(11);
});

test("opens the local projects workspace", async ({ page }) => {
    await page.goto("/projects");
    await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
    await expect(page.getByText("Create your first project")).toBeVisible();
});

test("serves discovery metadata and a custom not-found page", async ({ page, request }) => {
    const robotsResponse = await request.get("/robots.txt");
    expect(robotsResponse.ok()).toBe(true);
    expect(await robotsResponse.text()).toContain("Sitemap: http://localhost:3000/sitemap.xml");

    const sitemapResponse = await request.get("/sitemap.xml");
    expect(sitemapResponse.ok()).toBe(true);
    expect(await sitemapResponse.text()).toContain("<loc>http://localhost:3000/</loc>");

    const notFoundResponse = await page.goto("/missing-page");
    expect(notFoundResponse?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to home" })).toBeVisible();
});

async function createProject(page: import("@playwright/test").Page, name: string) {
    await page.goto("/projects");
    await page.getByRole("button", { name: "New project" }).first().click();
    await page.getByLabel("Project name").fill(name);
    await page.getByRole("button", { name: "Create project" }).click();
    await expect(page).toHaveURL(/\/projects\/[^/]+\/diagrams\/[^/]+/);
}

/**
 * Drops a library item at an offset from the first node's centre. The canvas frames the first node
 * once it lands, so later drops are placed relative to where that node ended up.
 */
async function dropNearFirstNode(
    page: import("@playwright/test").Page,
    source: import("@playwright/test").Locator,
    offset: { x: number; y: number },
) {
    const canvas = page.locator(".react-flow");
    const first = page.locator(".react-flow__node").first();
    await page.waitForTimeout(400);
    const node = (await first.boundingBox())!;
    const area = (await canvas.boundingBox())!;
    await source.dragTo(canvas, {
        targetPosition: {
            x: node.x - area.x + node.width / 2 + offset.x,
            y: node.y - area.y + node.height / 2 + offset.y,
        },
    });
}

function diagramSwitcher(page: import("@playwright/test").Page) {
    return page.locator('header [data-slot="dropdown-menu-trigger"]:visible');
}

test("keeps arrowheads outside class borders after insertion", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Class connections");
    await page.getByRole("textbox", { name: "Search nodes" }).fill("Class");
    const item = page.getByRole("button", { name: "Add Class", exact: true });
    const canvas = page.locator(".react-flow");
    await item.dragTo(canvas, { targetPosition: { x: 170, y: 420 } });
    await item.dragTo(canvas, { targetPosition: { x: 995, y: 220 } });
    const nodes = page.locator(".react-flow__node-component");
    await expect(nodes).toHaveCount(2);
    await expect(async () => {
        await page.locator(".react-flow__pane").click({ position: { x: 420, y: 520 } });
        await expect(nodes.locator(".react-flow__resize-control")).toHaveCount(0, { timeout: 500 });
    }).toPass({ timeout: 5000 });
    await nodes.first().hover();
    await nodes
        .first()
        .locator('[data-handleid="right"]')
        .dragTo(nodes.last().locator('[data-handleid="left"]'));
    const path = page.locator(".react-flow__edge-path");
    await expect(path).toHaveCount(1);
    await page.mouse.move(500, 600);
    const start = await nodes.first().boundingBox();
    const end = await nodes.last().boundingBox();
    const line = await path.boundingBox();
    expect(line!.x - (start!.x + start!.width)).toBeGreaterThan(2);
    expect(end!.x - (line!.x + line!.width)).toBeGreaterThan(2);
    const target = nodes.last();
    await target.getByRole("button", { name: "Collapse class" }).click();
    await expect.poll(async () => (await path.boundingBox())!.y).toBeLessThan(line!.y - 20);
    await target.getByRole("button", { name: "Expand class" }).click();
    await expect.poll(async () => (await path.boundingBox())!.y).toBeCloseTo(line!.y, 0);
});

test("edits UML enumeration values and folds sections on the node", async ({ page }) => {
    await createProject(page, "Enumeration diagram");
    await page.getByRole("textbox", { name: "Search nodes" }).fill("Class");
    await page.getByRole("button", { name: "Add Class", exact: true }).click();
    const node = page.locator("[data-component-node-id]");
    const choose = async (name: string) => {
        await node.getByRole("button", { name: "Edit class type" }).click();
        await page.getByRole("dialog").getByRole("button", { name, exact: true }).click();
    };
    await expect(page.getByRole("combobox", { name: "Class type" })).toHaveCount(0);
    await choose("Enum");
    await expect(node).toContainText("<<enum>>");
    await node.getByRole("button", { name: "Add value" }).click();
    const value = node.getByLabel("New value");
    await value.fill("PENDING");
    await value.press("Enter");
    await expect(node).toContainText("PENDING");
    // the next value is ready to type; Escape on an empty one just closes it
    await expect(value).toHaveValue("");
    await value.press("Escape");
    await expect(value).toHaveCount(0);
    await choose("Interface");
    await expect(node).not.toContainText("PENDING");
    await choose("Enum");
    await expect(node).toContainText("PENDING");
    const height = await node.evaluate((el) => el.clientHeight);
    await node.getByRole("button", { name: "Collapse Values" }).click();
    await expect(node).toContainText("Values (1)");
    await expect(node).not.toContainText("PENDING");
    await expect.poll(() => node.evaluate((el) => el.clientHeight)).toBe(height - 28);
    await node.getByRole("button", { name: "Collapse Fields" }).click();
    await expect(node).toContainText("Fields (0)");
    await expect(node.getByRole("button", { name: "Add method" })).toBeVisible();
    await node.getByRole("button", { name: "Expand Values" }).click();
    await expect(node).not.toContainText("Values (1)");
    await expect(node).toContainText("PENDING");
    await expect(node.getByRole("button", { name: "Expand Fields" })).toBeVisible();
    await page.locator(".react-flow__pane").click({ position: { x: 450, y: 80 } });
    await expect(node).toContainText("Fields (0)");
});

async function expectSingleRow(buttons: import("@playwright/test").Locator, count: number) {
    await expect(buttons).toHaveCount(count);
    await expect
        .poll(async () => {
            const boxes = await Promise.all(
                (await buttons.all()).map((item) => item.boundingBox()),
            );
            if (boxes.length !== count || boxes.some((box) => !box)) return Infinity;
            const tops = boxes.map((box) => box!.y);
            return Math.max(...tops) - Math.min(...tops);
        })
        .toBeLessThan(1);
}

test("edits UML class members on the canvas and persists them", async ({ page }) => {
    await createProject(page, "Class diagram");
    await page.getByRole("textbox", { name: "Search nodes" }).fill("Class");
    await page.getByRole("button", { name: "Add Class", exact: true }).click();
    const node = page.locator("[data-component-node-id]");
    await page.getByLabel("Class name").fill("Customer");
    await page.getByLabel("Class name").press("Enter");
    await expect(node).toContainText("Customer");
    await node.getByRole("button", { name: "Edit class type" }).click();
    await page.getByRole("button", { name: "Abstract", exact: true }).click();
    await expect(node).toContainText("<<abstract>>");
    await expect(node.getByText("Customer", { exact: true })).toHaveCSS("font-style", "normal");

    // members are typed in one line, with an optional visibility symbol and keywords
    await node.getByRole("button", { name: "Add field" }).click();
    const newField = node.getByLabel("New field");
    await newField.fill("static id: string");
    await newField.press("Enter");
    await expect(newField).toBeFocused();
    await newField.press("Escape");
    await node.getByRole("button", { name: "Add method" }).click();
    const newMethod = node.getByLabel("New method");
    await newMethod.fill("+ abstract save(): void");
    await newMethod.press("Tab");
    await expect(newMethod).toHaveValue("");
    await newMethod.press("Escape");
    // the static and abstract keywords stay written out in lowercase
    const fieldText = node.getByText("static id: string", { exact: true });
    const methodText = node.getByText("abstract save(): void", { exact: true });
    await expect(fieldText).toHaveCSS("text-decoration-line", "none");
    await expect(methodText).toHaveCSS("font-style", "normal");
    await expect(fieldText.locator("..")).toContainText("-");
    await expect(methodText.locator("..")).toContainText("+");
    const memberBounds = () => Promise.all([fieldText.boundingBox(), methodText.boundingBox()]);
    // A new row slides into place so the first measure waits until both rows line up
    await expect
        .poll(async () => {
            const [field, method] = await memberBounds();
            return field!.x - method!.x;
        })
        .toBe(0);
    const selectedBounds = await memberBounds();
    await page.locator(".react-flow__pane").click({ position: { x: 450, y: 80 } });
    await expect(node.getByRole("button", { name: "Add field" })).toHaveCount(0);
    expect(await memberBounds()).toEqual(selectedBounds);

    // the full editor still offers every option
    await node.getByText("Customer", { exact: true }).click();
    await node.getByRole("button", { name: "Edit field id: string" }).click();
    const dialog = page.getByRole("dialog", { name: "Edit field" });
    await expect(dialog).toBeVisible();
    await expect
        .poll(async () => {
            const frame = (await node.boundingBox())!;
            const popup = (await dialog.boundingBox())!;
            return Math.max(popup.x - frame.x - frame.width, frame.x - popup.x - popup.width);
        })
        .toBeGreaterThan(0);
    await expect
        .poll(async () => {
            const frame = (await node.boundingBox())!;
            const popup = (await dialog.boundingBox())!;
            return Math.abs(frame.y + frame.height / 2 - popup.y - popup.height / 2);
        })
        .toBeLessThan(2);
    await expectSingleRow(dialog.getByText(/^(static|constant)$/), 2);
    await expect(dialog.getByText(/^(readonly|final|const)$/)).toHaveCount(0);
    await dialog.getByLabel("Private", { exact: true }).hover();
    await expect(page.getByText("Private", { exact: true })).toBeVisible();
    await dialog.getByText("constant", { exact: true }).click();
    await page.getByLabel("field signature").fill("email: string");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(node).toContainText("static constant email: string");
    await node.getByRole("button", { name: "Edit method save(): void" }).click();
    await page.getByRole("button", { name: "Delete method", exact: true }).click();
    await expect(node).not.toContainText("save(): void");
    await page.keyboard.press("Control+z");
    await expect(node).toContainText("abstract save(): void");
    const expandedHeight = await node.evaluate((element) => element.clientHeight);
    await node.getByRole("button", { name: "Collapse class" }).click();
    await expect(node).not.toContainText("email: string");
    await expect(node).toContainText("Customer");
    await expect
        .poll(() => node.evaluate((element) => element.clientHeight))
        .toBeLessThan(expandedHeight);
    await page.getByRole("link", { name: "Done" }).click();
    await expect(page).toHaveURL("/projects");
    await page.getByText("Class diagram", { exact: true }).first().click();
    await node.getByRole("button", { name: "Expand class" }).click();
    await expect.poll(() => node.evaluate((element) => element.clientHeight)).toBe(expandedHeight);
    await expect(node).toContainText("static constant email: string");
    await expect(node).toContainText("abstract save(): void");

    // inline editing shows the whole line; Shift+Enter never ends it
    await node.getByText("static constant email: string", { exact: true }).dblclick();
    const inline = node.getByLabel("Inline field");
    await expect(inline).toHaveValue("- static constant email: string");
    await inline.fill("draft: string");
    await inline.press("Shift+Enter");
    await expect(inline).toBeFocused();
    await expect(inline).toHaveValue("draft: string");
    await inline.press("Escape");
    await expect(node.getByText("static constant email: string", { exact: true })).toBeVisible();
    await node.getByRole("button", { name: "Add field" }).click();
    const field = node.getByLabel("New field");
    await field.fill("id: number");
    await field.press("Shift+Enter");
    await expect(field).toBeFocused();
    await field.press("Enter");
    await expect(node).toContainText("id: number");
    await field.press("Escape");
    await node.getByRole("button", { name: "Move field id: number" }).press("ArrowUp");
    await expect(node).toHaveText(/id: number.*email: string/);
    await node.getByText("id: number", { exact: true }).hover();
    await node.getByRole("button", { name: "Delete field id: number" }).click();
    await expect(node).not.toContainText("id: number");
    await expect(node).toContainText("email: string");
    await page.keyboard.press("Control+z");
    await expect(node).toHaveText(/id: number.*email: string/);
});

test("creates a project and opens the empty React Flow canvas", async ({ page }) => {
    await createProject(page, "Commerce platform");

    await expect(diagramSwitcher(page)).toContainText("Workflow diagram");
    await expect(page.locator(".react-flow")).toBeVisible();
    await expect(page.locator(".react-flow__node")).toHaveCount(0);
    await expect(page.locator(".react-flow__controls")).toHaveCount(0);
    await expect(page.locator(".react-flow__minimap")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "React Flow attribution" })).toHaveCount(0);

    const exportButton = page.getByRole("button", { name: "Export", exact: true });
    await expect(exportButton).toBeVisible();
    await exportButton.click();
    await expect(page.getByRole("menu")).toHaveCount(0);
});

test("adds AWS, Google Cloud, and Kubernetes services from the node library", async ({ page }) => {
    await createProject(page, "Cloud architecture workspace");

    const searchNodes = page.getByRole("textbox", { name: "Search nodes" });
    await searchNodes.fill("EC2");
    const addEc2 = page.getByRole("button", { name: "Add EC2" });
    await expect(addEc2.locator("svg")).toHaveCSS("width", "24px");
    await addEc2.click();

    await searchNodes.fill("Cloud Run");
    const addCloudRun = page.getByRole("button", { name: "Add Cloud Run" });
    await expect(addCloudRun.locator("svg")).toHaveCSS("width", "24px");
    await addCloudRun.click();

    await searchNodes.fill("Deployment");
    const addDeployment = page.getByRole("button", { name: "Add Deployment" });
    await expect(addDeployment.locator("svg")).toHaveCSS("width", "24px");
    await addDeployment.click();

    const ec2Node = page.locator(".react-flow__node-component").filter({ hasText: "EC2" });
    const cloudRunNode = page
        .locator(".react-flow__node-component")
        .filter({ hasText: "Cloud Run" });
    const deploymentNode = page
        .locator(".react-flow__node-component")
        .filter({ hasText: "Deployment" });
    await expect(ec2Node).toBeVisible();
    await expect(cloudRunNode).toBeVisible();
    await expect(deploymentNode).toBeVisible();
    const ec2Icon = ec2Node.locator('[data-slot="component-node-icon"] svg');
    const cloudRunIcon = cloudRunNode.locator('[data-slot="component-node-icon"] svg');
    const deploymentIcon = deploymentNode.locator('[data-slot="component-node-icon"] svg');
    await expect(ec2Icon).toHaveCSS("width", "40px");
    await expect(cloudRunIcon).toHaveCSS("width", "40px");
    await expect(deploymentIcon).toHaveCSS("width", "40px");

    const ec2Fills = await ec2Icon
        .locator("path, rect")
        .evaluateAll((elements) => elements.map((element) => getComputedStyle(element).fill));
    const cloudRunFills = await cloudRunIcon
        .locator("path")
        .evaluateAll((elements) => elements.map((element) => getComputedStyle(element).fill));
    const deploymentFills = await deploymentIcon
        .locator("path")
        .evaluateAll((elements) => elements.map((element) => getComputedStyle(element).fill));
    expect(ec2Fills).toContain("rgb(237, 113, 0)");
    expect(cloudRunFills).toContain("rgb(66, 133, 244)");
    expect(cloudRunFills).toContain("rgb(174, 203, 250)");
    expect(deploymentFills).toContain("rgb(50, 108, 229)");

    const iconSettings = page.getByRole("region", { name: "Icon" });
    await ec2Node.dispatchEvent("click");
    await expect(iconSettings.getByText("Color", { exact: true })).toHaveCount(0);
    await expect(iconSettings.getByText("Background", { exact: true })).toHaveCount(0);
    await expect(iconSettings.getByRole("button", { name: "Use transparent" })).toHaveCount(0);

    await cloudRunNode.dispatchEvent("click");
    await expect(iconSettings.getByText("Color", { exact: true })).toHaveCount(0);
    await expect(iconSettings.getByText("Background", { exact: true })).toHaveCount(0);
    await expect(iconSettings.getByRole("button", { name: "Use transparent" })).toHaveCount(0);

    await deploymentNode.dispatchEvent("click");
    await expect(iconSettings.getByText("Color", { exact: true })).toHaveCount(0);
    await expect(iconSettings.getByText("Background", { exact: true })).toHaveCount(0);
    await expect(iconSettings.getByRole("button", { name: "Use transparent" })).toHaveCount(0);
});

test("adds configurable AI architecture nodes", async ({ page }) => {
    await createProject(page, "AI architecture workspace");

    await page.getByRole("textbox", { name: "Search nodes" }).fill("AI Agent");
    const addAiAgent = page.getByRole("button", { name: "Add AI Agent" });
    await expect(addAiAgent).toBeVisible();
    await addAiAgent.click();

    const aiAgentNode = page.locator(".react-flow__node-component").filter({ hasText: "AI Agent" });
    await expect(aiAgentNode).toBeVisible();
    await expect(aiAgentNode.locator('[data-slot="component-node-icon"] svg')).toHaveCSS(
        "width",
        "20px",
    );

    const iconSettings = page.getByRole("region", { name: "Icon" });
    await expect(iconSettings.getByText("Color", { exact: true })).toBeVisible();
    await expect(iconSettings.getByText("Background", { exact: true })).toBeVisible();
    await expect(iconSettings.getByRole("button", { name: "Use transparent" })).toBeVisible();
});

test("imports and reuses a custom SVG icon", async ({ page }) => {
    await createProject(page, "Custom icon workspace");

    await page.getByRole("button", { name: "Import custom icon" }).click();
    await page.getByRole("tab", { name: "Upload file" }).click();
    await page.getByLabel("Import icon file").setInputFiles({
        name: "payment_service.svg",
        mimeType: "image/svg+xml",
        buffer: Buffer.from(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#2563eb"/><path d="M7 12h10" stroke="white" stroke-width="2"/></svg>',
        ),
    });
    await page.getByRole("button", { name: "Add icon" }).click();

    await expect(page.getByText("Added “Payment service” to User.")).toBeVisible();
    const customItem = page.getByRole("button", { name: "Add Payment service" });
    await expect(customItem).toBeVisible();
    await expect(customItem.locator("img")).toHaveAttribute("src", /^data:image\/svg\+xml;base64,/);
    await customItem.click();

    const node = page.locator(".react-flow__node-component").filter({ hasText: "Payment service" });
    await expect(node).toBeVisible();
    await expect(node.locator('[data-slot="component-node-icon"] img')).toHaveAttribute(
        "src",
        /^data:image\/svg\+xml;base64,/,
    );

    await page.waitForTimeout(750);
    await page.reload();
    await expect(page.getByRole("button", { name: "Add Payment service" })).toBeVisible();
    await expect(
        page.locator(".react-flow__node-component").filter({ hasText: "Payment service" }),
    ).toBeVisible();
});

test("controls the editor side panels", async ({ page }) => {
    await createProject(page, "Panel controls");

    const systemComponent = page.getByRole("button", { name: "Add Server" });
    await expect(systemComponent).toBeVisible();

    await page.getByRole("button", { name: "Collapse all groups" }).click();
    await expect(systemComponent).toBeHidden();
    await page.getByRole("button", { name: "Expand all groups" }).click();
    await expect(systemComponent).toBeVisible();

    const canvasBeforeHidingPanels = await page.locator(".react-flow").boundingBox();
    await page.getByRole("button", { name: "Hide component library" }).click();
    await expect(page.getByText("Arko Library", { exact: true })).toBeHidden();
    // The panel glides away so the canvas needs a moment to take its place
    await expect
        .poll(async () => (await page.locator(".react-flow").boundingBox())!.x)
        .toBeLessThan(canvasBeforeHidingPanels!.x);
    await expect
        .poll(async () => (await page.locator(".react-flow").boundingBox())!.width)
        .toBeGreaterThan(canvasBeforeHidingPanels!.width);
    await page.getByRole("button", { name: "Show component library" }).click();
    await expect(page.getByText("Arko Library", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Hide configuration panel" }).click();
    await expect(page.locator("span.text-foreground", { hasText: /^Configuration$/ })).toBeHidden();
    await page.getByRole("button", { name: "Show configuration panel" }).click();
    await expect(
        page.locator("span.text-foreground", { hasText: /^Configuration$/ }),
    ).toBeVisible();

    await systemComponent.click();
    await expect(page.locator("#component-title")).toBeVisible();
    await page.getByRole("button", { name: "Collapse all configuration sections" }).click();
    await expect(page.locator("#component-title")).toBeHidden();
    await page.getByRole("button", { name: "Expand all configuration sections" }).click();
    await expect(page.locator("#component-title")).toBeVisible();
});

test("creates, edits, and persists a component node", async ({ page }) => {
    test.slow();
    await createProject(page, "Component workspace");
    await expect(page.getByText("Arko Library", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Add Server" }).click();

    await page.locator("#component-title").fill("API gateway");
    await page.locator("#component-title").blur();

    const node = page.locator(".react-flow__node").filter({ hasText: "API gateway" });
    await expect(node).toBeVisible();
    await expect(page.getByRole("button", { name: "Icon above text" })).toHaveAttribute(
        "data-pressed",
        "",
    );
    await page.getByRole("button", { name: "Icon beside text" }).click();
    await page.locator("#component-description").fill("Routes public requests");
    await page.locator("#component-description").blur();
    const shadowSwitch = page.getByRole("button", { name: "Use shadow" });
    await expect(shadowSwitch).toHaveAttribute("aria-pressed", "false");
    await shadowSwitch.click();
    await expect(shadowSwitch).toHaveAttribute("aria-pressed", "true");

    const transparentIconSwitch = page
        .getByRole("region", { name: "Icon" })
        .getByRole("button", { name: "Use transparent" });
    await expect(transparentIconSwitch).toHaveAttribute("aria-pressed", "false");
    await transparentIconSwitch.click();
    await expect(transparentIconSwitch).toHaveAttribute("aria-pressed", "true");
    await expect(node.locator('[data-slot="component-node-icon"]')).toHaveCSS(
        "background-color",
        "rgba(0, 0, 0, 0)",
    );

    await page.getByRole("combobox", { name: "Icon size" }).click();
    await page.getByRole("option", { name: "Large" }).click();
    await expect(node.locator('[data-slot="component-node-icon"] svg')).toHaveCSS("width", "24px");

    const fillControl = page.getByRole("button", { name: "Choose fill" });
    const resetFill = page.getByRole("button", { name: "Reset fill" });
    const fillControlBounds = await fillControl.boundingBox();
    const resetFillBounds = await resetFill.boundingBox();
    expect(resetFillBounds!.height).toBeCloseTo(fillControlBounds!.height, 0);
    expect(resetFillBounds!.width).toBeCloseTo(fillControlBounds!.height, 0);

    await fillControl.click();
    await expect(page.getByRole("tab", { name: "Grid" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Spectrum" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Slider" })).toBeVisible();
    await page.getByLabel("Color value in HEX").fill("#123456");
    await page.keyboard.press("Escape");

    const nodeFrame = page.locator(".react-flow__node").first();
    const resizeHandle = nodeFrame.locator(".react-flow__resize-control.handle.bottom.right");
    const beforeResize = await nodeFrame.boundingBox();
    const handleBox = await resizeHandle.boundingBox();
    expect(beforeResize).not.toBeNull();
    expect(handleBox).not.toBeNull();
    await page.mouse.move(
        handleBox!.x + handleBox!.width / 2,
        handleBox!.y + handleBox!.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(handleBox!.x + 96, handleBox!.y + 64, { steps: 8 });
    await page.mouse.up();
    const afterResize = await nodeFrame.boundingBox();
    expect(afterResize!.width).toBeGreaterThan(beforeResize!.width + 64);
    expect(afterResize!.height).toBeGreaterThan(beforeResize!.height + 32);

    const expandedHandleBox = await resizeHandle.boundingBox();
    expect(expandedHandleBox).not.toBeNull();
    await page.mouse.move(
        expandedHandleBox!.x + expandedHandleBox!.width / 2,
        expandedHandleBox!.y + expandedHandleBox!.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(expandedHandleBox!.x - 400, expandedHandleBox!.y - 300, { steps: 8 });
    await page.mouse.up();
    const minimumBounds = await nodeFrame.boundingBox();
    expect(minimumBounds!.width).toBeCloseTo(160, 0);
    expect(minimumBounds!.height).toBeCloseTo(72, 0);

    const component = page.locator('.react-flow__node article[aria-label="API gateway"]');
    await expect(component).toHaveCSS("background-color", "rgb(18, 52, 86)");
    await page.getByRole("button", { name: "Icon above text" }).click();
    await expect(page.getByRole("button", { name: "Icon above text" })).toHaveAttribute(
        "data-pressed",
        "",
    );
    await expect(component).toHaveCSS("flex-direction", "column");
    await expect(page.getByRole("button", { name: "circle frame" })).toBeVisible();
    const verticalBounds = await nodeFrame.boundingBox();
    expect(verticalBounds!.width).toBeCloseTo(120, 0);
    expect(verticalBounds!.height).toBeCloseTo(120, 0);
    await page.getByRole("button", { name: "Icon beside text" }).click();
    await expect(component).toHaveCSS("flex-direction", "row");
    await expect(page.getByRole("button", { name: "circle frame" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "rectangle frame" })).toBeVisible();
    await expect(page.getByRole("button", { name: "none frame" })).toBeVisible();
    const horizontalBounds = await nodeFrame.boundingBox();
    expect(horizontalBounds!.width).toBeCloseTo(224, 0);
    expect(horizontalBounds!.height).toBeCloseTo(72, 0);

    const fittedHandleBox = await resizeHandle.boundingBox();
    expect(fittedHandleBox).not.toBeNull();
    await page.mouse.move(
        fittedHandleBox!.x + fittedHandleBox!.width / 2,
        fittedHandleBox!.y + fittedHandleBox!.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(fittedHandleBox!.x + 80, fittedHandleBox!.y + 48, { steps: 8 });
    await page.mouse.up();
    await page.getByRole("button", { name: "Make it fit" }).click();
    const refittedBounds = await nodeFrame.boundingBox();
    expect(refittedBounds!.width).toBeCloseTo(224, 0);
    expect(refittedBounds!.height).toBeCloseTo(72, 0);

    await page.getByRole("button", { name: "Text only" }).click();
    await expect(component.locator('[data-slot="component-node-icon"]')).toHaveCount(0);
    await expect(component.locator("p")).toHaveText("API gateway");
    await page.getByRole("button", { name: "Icon only" }).click();
    await expect(component.locator('[data-slot="component-node-icon"]')).toHaveCount(1);
    await expect(component.locator("p")).toHaveCount(0);

    const iconOnlyBounds = await nodeFrame.boundingBox();
    expect(iconOnlyBounds!.width).toBeCloseTo(72, 0);
    expect(iconOnlyBounds!.height).toBeCloseTo(72, 0);

    await page.waitForTimeout(350);
    await page.reload();
    const persistedNode = page.locator('.react-flow__node article[aria-label="API gateway"]');
    await expect(persistedNode).toBeVisible();
    const persistedFrame = page.locator(".react-flow__node").first();
    const persistedBounds = await persistedFrame.boundingBox();
    expect(persistedBounds!.width).toBeCloseTo(72, 0);
    expect(persistedBounds!.height).toBeCloseTo(72, 0);
    await persistedNode.click();
    await expect(page.getByRole("button", { name: "Use shadow" })).toHaveAttribute(
        "aria-pressed",
        "true",
    );
    await expect(page.getByRole("button", { name: "Icon only" })).toHaveAttribute(
        "data-pressed",
        "",
    );
});

test("drags a library node onto the canvas", async ({ page }) => {
    await createProject(page, "Drag workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 480, y: 320 } });

    await expect(page.locator(".react-flow__node").filter({ hasText: "Server" })).toBeVisible();
});

test("arranges and styles multiple selected nodes", async ({ page }) => {
    await createProject(page, "Multi selection workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 160, y: 240 } });
    await source.dragTo(canvas, { targetPosition: { x: 420, y: 440 } });

    const nodes = page.locator(".react-flow__node");
    await expect(nodes).toHaveCount(2);
    await nodes.nth(0).click();
    await page.keyboard.down("Shift");
    await nodes.nth(1).click();
    await page.keyboard.up("Shift");

    await expect(page.getByText("2 selected", { exact: true })).toBeVisible();
    await expect(page.getByText("Arrange", { exact: true })).toBeVisible();
    await expect(page.locator("#component-title")).toHaveCount(0);

    await page.getByRole("button", { name: "Align top" }).click();
    const firstBounds = await nodes.nth(0).boundingBox();
    const secondBounds = await nodes.nth(1).boundingBox();
    expect(firstBounds!.y).toBeCloseTo(secondBounds!.y, 0);

    await page.getByRole("button", { name: "green color preset" }).click();
    await expect(nodes.nth(0).locator("article")).toHaveClass(/bg-emerald-50/);
    await expect(nodes.nth(1).locator("article")).toHaveClass(/bg-emerald-50/);
});

test("supports keyboard editing commands", async ({ page }) => {
    await createProject(page, "Keyboard shortcuts workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 180, y: 240 } });
    await source.dragTo(canvas, { targetPosition: { x: 460, y: 400 } });

    const nodes = page.locator(".react-flow__node");
    await expect(nodes).toHaveCount(2);

    const search = page.getByRole("textbox", { name: "Search nodes" });
    await search.fill("Client");
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Delete");
    await expect(search).toHaveValue("");
    await expect(nodes).toHaveCount(2);

    await nodes.nth(0).click();
    await nodes.nth(1).click({ modifiers: ["Shift"] });
    await expect(page.getByText("2 selected", { exact: true })).toBeVisible();

    await page.keyboard.press("Control+d");
    await expect(nodes).toHaveCount(4);
    await page.keyboard.press("Control+z");
    await expect(nodes).toHaveCount(2);
    await page.keyboard.press("Control+y");
    await expect(nodes).toHaveCount(4);

    await page.keyboard.press("Control+c");
    await page.keyboard.press("Control+v");
    await expect(nodes).toHaveCount(6);
    await page.keyboard.press("Control+x");
    await expect(nodes).toHaveCount(4);
    await page.keyboard.press("Control+z");
    await expect(nodes).toHaveCount(6);

    await page.keyboard.press("Control+a");
    await expect(page.getByText("6 selected", { exact: true })).toBeVisible();
    await page.keyboard.press("Delete");
    await expect(nodes).toHaveCount(0);
});

test("edits a node from its context menu", async ({ page, browserName }) => {
    await enableClipboard(page, browserName);
    await createProject(page, "Context menu workspace");
    await page.getByRole("button", { name: "Add Server" }).click();

    const nodes = page.locator(".react-flow__node");
    await expect(nodes).toHaveCount(1);
    await nodes.first().click({ button: "right" });

    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: /Cut/ })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: /Copy as PNG/ })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: /Bring forward/ })).toBeDisabled();
    await expect(menu.getByRole("menuitem", { name: /Send backward/ })).toBeDisabled();
    await expect(menu.getByRole("menuitem", { name: /Paste/ })).toBeDisabled();

    await menu.getByRole("menuitem", { name: /^Copy Ctrl\+C$/ }).click();
    await nodes.first().click({ button: "right" });
    await expect(page.getByRole("menuitem", { name: /Paste/ })).toBeEnabled();
    await page.getByRole("menuitem", { name: /Paste/ }).click();
    await expect(nodes).toHaveCount(2);

    await nodes.first().click({ button: "right", force: true });
    await menu.getByRole("menuitem", { name: /Copy as PNG/ }).click();
    await expect(page.getByText("Copied as PNG.")).toBeVisible();

    await nodes.first().click({ button: "right", force: true });
    await page.getByRole("menuitem", { name: /Copy as SVG/ }).click();
    await expect(page.getByText("Copied as SVG.")).toBeVisible();

    await nodes.first().click({ button: "right", force: true });
    await menu.getByRole("menuitem", { name: /Duplicate/ }).click();
    await expect(nodes).toHaveCount(3);

    await nodes.last().click({ button: "right", force: true });
    await page.getByRole("menuitem", { name: /^Lock/ }).click();
    await expect(nodes.last().locator(".react-flow__resize-control")).toHaveCount(0);

    await nodes.last().click({ button: "right", force: true });
    await expect(page.getByRole("menuitem", { name: /^Unlock/ })).toBeVisible();
    await page.getByRole("menuitem", { name: /Delete/ }).click();
    await expect(nodes).toHaveCount(2);
});

test("copies a group and a marquee selection as an image", async ({ page, browserName }) => {
    await enableClipboard(page, browserName);
    await createProject(page, "Copy image workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 120, y: 240 } });
    await source.dragTo(canvas, { targetPosition: { x: 400, y: 420 } });
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Control+g");

    const group = page.locator(".react-flow__node-group");
    await expect(group).toHaveCount(1);
    const box = (await group.locator("section").boundingBox())!;

    const readClipboardPng = () =>
        page.evaluate(async () => {
            const [item] = await navigator.clipboard.read();
            const bytes = await (await item.getType("image/png")).arrayBuffer();
            const png = new DataView(bytes);
            return { width: png.getUint32(16), height: png.getUint32(20) };
        });

    // right-clicking inside the group body copies the whole group, children included
    await page.mouse.click(box.x + 8, box.y + box.height - 8, { button: "right" });
    await page.getByRole("menuitem", { name: /Copy as PNG/ }).click();
    await expect(page.getByText("Copied as PNG.")).toBeVisible();
    const png = await readClipboardPng();
    expect(png.width).toBeGreaterThan(box.width * 2 - 8);
    expect(png.height).toBeGreaterThan(box.height * 2 - 8);

    await page.mouse.click(box.x + 8, box.y + box.height - 8, { button: "right" });
    await page.getByRole("menuitem", { name: /Copy as SVG/ }).click();
    await expect(page.getByText("Copied as SVG.")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("<svg");
});

test("groups a marquee selection and supports nested groups", async ({ page, browserName }) => {
    await createProject(page, "Nested groups workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 120, y: 240 } });
    await source.dragTo(canvas, { targetPosition: { x: 400, y: 420 } });

    const componentNodes = page.locator(".react-flow__node-component");
    await expect(componentNodes).toHaveCount(2);
    const firstBounds = await componentNodes.nth(0).boundingBox();
    const secondBounds = await componentNodes.nth(1).boundingBox();
    expect(firstBounds).not.toBeNull();
    expect(secondBounds).not.toBeNull();

    const selectionLeft = Math.min(firstBounds!.x, secondBounds!.x) - 20;
    const selectionTop = Math.min(firstBounds!.y, secondBounds!.y) - 20;
    const selectionRight = Math.max(
        firstBounds!.x + firstBounds!.width,
        secondBounds!.x + secondBounds!.width,
    );
    const selectionBottom = Math.max(
        firstBounds!.y + firstBounds!.height,
        secondBounds!.y + secondBounds!.height,
    );

    if (browserName === "webkit") {
        // Playwright's synthetic WebKit mouse does not start React Flow's selection rectangle.
        // WebKit still covers the same group flow; Chromium and Firefox cover the marquee input.
        await componentNodes.nth(0).click();
        await componentNodes.nth(1).click({ modifiers: ["Shift"] });
    } else {
        await page.mouse.move(selectionLeft, selectionTop);
        await page.mouse.down();
        await page.mouse.move(selectionRight + 20, selectionBottom + 20, { steps: 12 });
        await page.mouse.up();
    }
    await expect(page.locator(".react-flow__node.selected")).toHaveCount(2);

    const selectionTarget =
        browserName === "webkit"
            ? componentNodes.first()
            : page.locator(".react-flow__nodesselection-rect");
    await selectionTarget.click({ button: "right" });
    await expect(page.getByRole("menuitem", { name: /^Group Ctrl\+G$/ })).toBeEnabled();
    await page.getByRole("menuitem", { name: /^Group Ctrl\+G$/ }).click();

    const groupNodes = page.locator(".react-flow__node-group");
    await expect(groupNodes).toHaveCount(1);
    await expect(groupNodes.first().getByText("Group", { exact: true })).toBeVisible();
    await expect(groupNodes.first().locator("section")).toHaveCSS("border-style", "dashed");
    const groupBounds = await groupNodes.first().boundingBox();
    const groupedFirstBounds = await componentNodes.nth(0).boundingBox();
    const groupedSecondBounds = await componentNodes.nth(1).boundingBox();
    expect(groupBounds!.x).toBeLessThan(groupedFirstBounds!.x);
    expect(groupBounds!.y).toBeLessThan(groupedFirstBounds!.y);
    expect(groupBounds!.x + groupBounds!.width).toBeGreaterThan(
        groupedSecondBounds!.x + groupedSecondBounds!.width,
    );
    await page.screenshot({ path: "test-results/group-preview.png" });

    await source.dragTo(canvas, { targetPosition: { x: 430, y: 620 } });
    await expect(componentNodes).toHaveCount(3);
    await groupNodes.first().click({ position: { x: 8, y: 8 }, force: true });
    await componentNodes.last().click({ modifiers: ["Shift"] });
    await expect(page.locator(".react-flow__node.selected")).toHaveCount(2);
    await page.keyboard.press("Control+g");
    await expect(groupNodes).toHaveCount(2);

    await page.waitForTimeout(350);
    await page.reload();
    await expect(page.locator(".react-flow__node-group")).toHaveCount(2);
    await expect(page.locator(".react-flow__node-component")).toHaveCount(3);
});

test("renames, recolors, nests, grows and ungroups groups like a design tool", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Group behaviors workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 120, y: 200 } });
    await source.dragTo(canvas, { targetPosition: { x: 420, y: 200 } });
    const components = page.locator(".react-flow__node-component");
    const groups = page.locator(".react-flow__node-group");
    await expect(components).toHaveCount(2);

    await page.keyboard.press("Control+a");
    await page.keyboard.press("Control+g");
    await expect(groups).toHaveCount(1);

    // rename with double click on the label
    await groups.first().getByText("Group", { exact: true }).dblclick();
    const nameInput = page.getByRole("textbox", { name: "Group name" });
    await expect(nameInput).toBeFocused();
    await nameInput.fill("Backend");
    await nameInput.press("Enter");
    await expect(groups.first().getByText("Backend", { exact: true })).toBeVisible();

    // palette in the inspector recolors the group
    await groups.first().getByText("Backend", { exact: true }).click();
    await page.getByRole("button", { name: "blue group color" }).click();
    await expect(groups.first().locator("section")).toHaveClass(/border-blue-300/);

    async function drag(index: number, dx: number, dy: number) {
        const box = (await components.nth(index).boundingBox())!;
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + dx, y + dy, { steps: 16 });
        await page.mouse.up();
    }

    // dragging a child outwards grows the group (right/bottom) instead of letting it escape
    const before = (await groups.first().boundingBox())!;
    const rightChild = (await components.nth(0).boundingBox())!;
    await drag(0, 240, 120);
    const grown = (await groups.first().boundingBox())!;
    expect(grown.width).toBeGreaterThan(before.width + 200);
    const movedRight = (await components.nth(0).boundingBox())!;
    expect(movedRight.x).toBeGreaterThan(rightChild.x + 200);
    expect(movedRight.x + movedRight.width).toBeLessThanOrEqual(grown.x + grown.width);

    // ...and towards the top-left: the group origin moves but children stay under the cursor
    const leftChild = (await components.nth(1).boundingBox())!;
    await drag(1, -160, -80);
    const movedLeft = (await components.nth(1).boundingBox())!;
    expect(Math.abs(movedLeft.x - (leftChild.x - 160))).toBeLessThanOrEqual(16);
    expect(Math.abs(movedLeft.y - (leftChild.y - 80))).toBeLessThanOrEqual(16);
    const grownLeft = (await groups.first().boundingBox())!;
    expect(grownLeft.x).toBeLessThan(grown.x - 100);
    expect(movedLeft.x - grownLeft.x).toBeGreaterThanOrEqual(31);

    // dragging empty space inside the group moves the whole group
    const bodyBefore = (await groups.first().boundingBox())!;
    const childBefore = (await components.nth(0).boundingBox())!;
    const bodyX = bodyBefore.x + bodyBefore.width - 14;
    const bodyY = bodyBefore.y + bodyBefore.height - 14;
    await page.mouse.move(bodyX, bodyY);
    await page.mouse.down();
    await page.mouse.move(bodyX + 40, bodyY + 30, { steps: 8 });
    await page.mouse.up();
    const bodyAfter = (await groups.first().boundingBox())!;
    const childAfter = (await components.nth(0).boundingBox())!;
    expect(bodyAfter.x - bodyBefore.x).toBeGreaterThan(25);
    expect(
        Math.abs(childAfter.x - childBefore.x - (bodyAfter.x - bodyBefore.x)),
    ).toBeLessThanOrEqual(2);

    // both children selected together (no marquee inside a group)...
    await components.nth(0).click();
    await components.nth(1).click({ modifiers: ["Shift"] });
    await expect(page.locator(".react-flow__node-component.selected")).toHaveCount(2);
    await expect(page.locator(".react-flow__node-group.selected")).toHaveCount(0);

    // ...so Ctrl+G nests a new group inside the existing one
    await page.keyboard.press("Control+g");
    await expect(groups).toHaveCount(2);
    const nested = page.locator(".react-flow__node-group[data-id]").filter({
        has: page.locator('section[aria-label="Group"]'),
    });
    await expect(nested).toHaveCount(1);
    await page.screenshot({ path: "test-results/group-behaviors.png" });

    // the outer group stays snug (same padding) around the inner group while it moves
    const innerBefore = (await nested.boundingBox())!;
    const outerBefore = (await groups.filter({ hasText: "Backend" }).boundingBox())!;
    await page.mouse.move(innerBefore.x + 60, innerBefore.y + 2);
    await page.mouse.down();
    await page.mouse.move(innerBefore.x + 60 + 200, innerBefore.y + 2 + 40, { steps: 12 });
    await page.mouse.up();
    const innerAfter = (await nested.boundingBox())!;
    const outerAfter = (await groups.filter({ hasText: "Backend" }).boundingBox())!;
    expect(innerAfter.x).toBeGreaterThan(innerBefore.x + 150);
    expect(outerAfter.x - innerAfter.x).toBeCloseTo(outerBefore.x - innerBefore.x, 0);
    expect(outerAfter.width).toBeCloseTo(outerBefore.width, 0);

    // ungroup the inner group: its children return to the outer group
    await nested.getByText("Group", { exact: true }).click();
    await page.keyboard.press("Control+Shift+g");
    await expect(groups).toHaveCount(1);
    await expect(components).toHaveCount(2);
});

test("aligns nodes inside and outside groups on the canvas", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Align across groups workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 300, y: 250 } });
    await source.dragTo(canvas, { targetPosition: { x: 560, y: 270 } });
    const components = page.locator(".react-flow__node-component");
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Control+g");
    await source.dragTo(canvas, { targetPosition: { x: 820, y: 560 } });
    await expect(components).toHaveCount(3);

    const checks = [
        ["Align left", (b: Box) => b.x],
        ["Align horizontal centers", (b: Box) => b.x + b.width / 2],
        ["Align right", (b: Box) => b.x + b.width],
        ["Align top", (b: Box) => b.y],
        ["Align vertical centers", (b: Box) => b.y + b.height / 2],
        ["Align bottom", (b: Box) => b.y + b.height],
    ] as const;
    type Box = { x: number; y: number; width: number; height: number };

    for (const [name, measure] of checks) {
        // Ctrl+A selects the group, its two nodes and the loose node: the group moves as one block
        await page.keyboard.press("Control+a");
        await expect(page.getByText("4 selected", { exact: true })).toBeVisible();

        await page.getByRole("button", { name }).click();
        const groupBox = (await page.locator(".react-flow__node-group").boundingBox())!;
        const looseBox = (await components.last().boundingBox())!;
        expect(Math.abs(measure(groupBox) - measure(looseBox)), name).toBeLessThanOrEqual(1);
    }
});

test("connects a group to a node with its 12 connection handles", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Group connection workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 300, y: 250 } });
    await source.dragTo(canvas, { targetPosition: { x: 560, y: 270 } });
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Control+g");
    await source.dragTo(canvas, { targetPosition: { x: 900, y: 560 } });

    const group = page.locator(".react-flow__node-group");
    await expect(group.locator(".react-flow__handle")).toHaveCount(12);

    const groupBox = (await group.boundingBox())!;
    await page.mouse.move(groupBox.x + groupBox.width / 2, groupBox.y + 2);
    const handle = group.locator('.react-flow__handle[data-handleid="bottom"]');
    await expect(handle).toHaveCSS("opacity", "1");
    const from = (await handle.boundingBox())!;
    const looseNode = page.locator(".react-flow__node-component").last();
    await looseNode.hover();
    const target = (await looseNode.locator('[data-handleid="top"]').boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, {
        steps: 12,
    });
    await page.mouse.up();

    await expect(page.locator(".react-flow__edge")).toHaveCount(1);
});

test("makes node and group fills transparent", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Transparent fill workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 300, y: 250 } });
    await source.dragTo(canvas, { targetPosition: { x: 560, y: 270 } });

    await page.locator(".react-flow__node-component").first().click();
    await page.getByRole("button", { name: "Use transparent" }).first().click();
    const nodeFill = await page
        .locator(".react-flow__node-component")
        .first()
        .evaluate((element) => {
            const surface = [element, ...element.querySelectorAll("*")].find(
                (item) => (item as HTMLElement).style.backgroundColor === "transparent",
            );
            return surface ? "transparent" : "filled";
        });
    expect(nodeFill).toBe("transparent");

    await page.keyboard.press("Control+a");
    await page.keyboard.press("Control+g");
    const group = page.locator(".react-flow__node-group section");
    const before = await group.evaluate((el) => getComputedStyle(el).backgroundColor);
    await page.getByRole("switch", { name: "Use transparent" }).click();
    expect(before).not.toBe("rgba(0, 0, 0, 0)");
    await expect
        .poll(() => group.evaluate((el) => getComputedStyle(el).backgroundColor))
        .toBe("rgba(0, 0, 0, 0)");
});

test("resizes a group by hand and fits it back", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Group resize workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 300, y: 250 } });
    await source.dragTo(canvas, { targetPosition: { x: 560, y: 270 } });
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Control+g");

    const group = page.locator(".react-flow__node-group");
    const snug = (await group.boundingBox())!;
    await expect(group.locator(".react-flow__resize-control")).toHaveCount(8);

    const grab = async (position: string, dx: number, dy: number) => {
        const handle = (await group
            .locator(`.react-flow__resize-control.${position}`)
            .boundingBox())!;
        const x = handle.x + handle.width / 2;
        const y = handle.y + handle.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + dx, y + dy, { steps: 10 });
        await page.mouse.up();
    };

    await grab("bottom.right", 120, 90);
    const grown = (await group.boundingBox())!;
    expect(grown.width).toBeGreaterThan(snug.width + 100);
    expect(grown.height).toBeGreaterThan(snug.height + 70);

    const childBefore = (await page.locator(".react-flow__node-component").first().boundingBox())!;
    // Snap to grid rounds a drag to 16px steps, so move by whole grid steps.
    await grab("top.left", -64, -48);
    const grownLeft = (await group.boundingBox())!;
    expect(grownLeft.x).toBeLessThan(grown.x - 50);
    const childAfter = (await page.locator(".react-flow__node-component").first().boundingBox())!;
    expect(Math.abs(childAfter.x - childBefore.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(childAfter.y - childBefore.y)).toBeLessThanOrEqual(1);

    // shrinking past the children is clamped to their padding
    await grab("bottom.right", -600, -600);
    const clamped = (await group.boundingBox())!;
    expect(clamped.width).toBeGreaterThanOrEqual(snug.width - 1);

    await page.getByRole("button", { name: "Make it fit" }).click();
    await expect
        .poll(async () => Math.round((await group.boundingBox())!.width))
        .toBe(Math.round(snug.width));
    expect(Math.round((await group.boundingBox())!.height)).toBe(Math.round(snug.height));
});

test("shows alignment guides for nodes inside a group and for the group itself", async ({
    page,
}) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Group guides workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 300, y: 250 } });
    await source.dragTo(canvas, { targetPosition: { x: 620, y: 330 } });
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Control+g");
    await source.dragTo(canvas, { targetPosition: { x: 1000, y: 700 } });

    const components = page.locator(".react-flow__node-component");
    const vertical = page.locator('[data-slot="alignment-guide-vertical"]');
    const horizontal = page.locator('[data-slot="alignment-guide-horizontal"]');
    await expect(components).toHaveCount(3);

    // drag the grouped node so its top edge lines up with the other grouped node's top edge
    const mover = (await components.nth(1).boundingBox())!;
    const anchor = (await components.nth(0).boundingBox())!;
    const startX = mover.x + mover.width / 2;
    const startY = mover.y + mover.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX, startY + (anchor.y - mover.y) + 3, { steps: 12 });
    await expect(horizontal.first()).toBeVisible();
    // the guide is drawn at the shared top edge in canvas space, not offset by the group origin
    const guide = (await horizontal.first().boundingBox())!;
    expect(Math.abs(guide.y - anchor.y)).toBeLessThanOrEqual(3);
    await page.mouse.up();
    await expect(page.locator('[data-slot^="alignment-guide-"]')).toHaveCount(0);

    // dragging the loose node next to the group's edge also snaps against the group
    const loose = (await components.nth(2).boundingBox())!;
    const group = (await page.locator(".react-flow__node-group").boundingBox())!;
    await page.mouse.move(loose.x + loose.width / 2, loose.y + loose.height / 2);
    await page.mouse.down();
    await page.mouse.move(
        loose.x + loose.width / 2 + (group.x - loose.x) + 2,
        loose.y + loose.height / 2 - 40,
        { steps: 12 },
    );
    await expect(vertical.first()).toBeVisible();
    await page.mouse.up();
});

test("pans the canvas only with the middle mouse button", async ({ page }) => {
    await createProject(page, "Canvas navigation workspace");

    const pane = page.locator(".react-flow__pane");
    const viewport = page.locator(".react-flow__viewport");
    const paneBounds = await pane.boundingBox();
    expect(paneBounds).not.toBeNull();
    const start = {
        x: paneBounds!.x + paneBounds!.width / 2,
        y: paneBounds!.y + paneBounds!.height / 2,
    };
    const initialTransform = await viewport.getAttribute("style");

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 120, start.y + 80, { steps: 8 });
    await page.mouse.up();
    await expect(viewport).toHaveAttribute("style", initialTransform!);

    await page.mouse.move(start.x, start.y);
    await page.mouse.down({ button: "middle" });
    const panningCanvas = page.locator(".arko-canvas-middle-panning");
    await expect(panningCanvas).toBeVisible();
    await expect
        .poll(() => panningCanvas.evaluate((element) => getComputedStyle(element).cursor))
        .toContain("arko-hand-cursor.svg");
    await page.mouse.move(start.x + 120, start.y + 80, { steps: 8 });
    await page.mouse.up({ button: "middle" });
    await expect(panningCanvas).toHaveCount(0);
    await expect(viewport).not.toHaveAttribute("style", initialTransform!);
});

test("uses the canvas toolbar to navigate and frame the diagram", async ({ page }) => {
    await createProject(page, "Canvas toolbar workspace");

    const toolbar = page.getByRole("toolbar", { name: "Canvas tools" });
    const pane = page.locator(".react-flow__pane");
    const viewport = page.locator(".react-flow__viewport");
    const paneBounds = await pane.boundingBox();
    expect(paneBounds).not.toBeNull();

    await expect(toolbar.getByRole("button", { name: "Add text" })).toHaveCount(0);
    await expect(toolbar.getByRole("button", { name: "Add note" })).toHaveCount(0);
    await expect(toolbar.getByRole("button", { name: "Connect nodes" })).toHaveCount(0);

    const initialTransform = await viewport.getAttribute("style");
    await toolbar.getByRole("button", { name: "Hand tool" }).click();
    await page.mouse.move(paneBounds!.x + 100, paneBounds!.y + 500);
    await page.mouse.down();
    await page.mouse.move(paneBounds!.x + 180, paneBounds!.y + 560, { steps: 6 });
    await page.mouse.up();
    await expect(viewport).not.toHaveAttribute("style", initialTransform!);

    await toolbar.getByRole("button", { name: "Select", exact: true }).click();
    await page.getByRole("button", { name: "Add Server" }).click();
    await page.locator(".react-flow__node-component").first().click();
    await expect(toolbar.getByRole("button", { name: "Zoom to selection" })).toBeEnabled();
    await toolbar.getByRole("button", { name: "Zoom to selection" }).click();
    await toolbar.getByRole("button", { name: "Zoom out" }).click();
    await toolbar.getByRole("button", { name: "Zoom in" }).click();
    await toolbar.getByRole("button", { name: "Fit view" }).click();

    const snapToGrid = toolbar.getByRole("button", { name: "Snap to grid" });
    const gridVisibility = toolbar.getByRole("button", { name: "Grid visibility" });
    await expect(snapToGrid).toHaveAttribute("aria-pressed", "true");
    await expect(gridVisibility).toHaveAttribute("aria-pressed", "true");

    await gridVisibility.click();
    await expect(gridVisibility).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".react-flow__background")).toHaveCount(0);
    await snapToGrid.click();
    await expect(snapToGrid).toHaveAttribute("aria-pressed", "false");
});

test("shows alignment guides while dragging a node", async ({ page }) => {
    await createProject(page, "Alignment guides workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 160, y: 220 } });
    await source.dragTo(canvas, { targetPosition: { x: 420, y: 440 } });

    const nodes = page.locator(".react-flow__node");
    const reference = await nodes.nth(0).boundingBox();
    const dragged = await nodes.nth(1).boundingBox();
    expect(reference).not.toBeNull();
    expect(dragged).not.toBeNull();

    await page.mouse.move(dragged!.x + dragged!.width / 2, dragged!.y + dragged!.height / 2);
    await page.mouse.down();
    await page.mouse.move(
        dragged!.x + dragged!.width / 2 - 48,
        dragged!.y + dragged!.height / 2 + reference!.y - dragged!.y,
        { steps: 12 },
    );

    const horizontalGuides = page.locator('[data-slot="alignment-guide-horizontal"]');
    await expect(horizontalGuides).toHaveCount(3);
    await expect(horizontalGuides.first()).toBeVisible();
    await page.mouse.up();
    await expect(page.locator('[data-slot^="alignment-guide-"]')).toHaveCount(0);

    const snapped = await nodes.nth(1).boundingBox();
    expect(snapped!.y).toBeCloseTo(reference!.y, 0);

    const resizeHandle = nodes.nth(1).locator(".react-flow__resize-control.handle.bottom.right");
    await expect(resizeHandle).toBeVisible();
    const handleBounds = await resizeHandle.boundingBox();
    expect(handleBounds).not.toBeNull();
    await page.mouse.move(
        handleBounds!.x + handleBounds!.width / 2,
        handleBounds!.y + handleBounds!.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(handleBounds!.x + 160, handleBounds!.y + 80, { steps: 10 });
    await page.mouse.up();

    const largeNode = await nodes.nth(1).boundingBox();
    const smallNode = await nodes.nth(0).boundingBox();
    expect(largeNode!.width).toBeGreaterThan(smallNode!.width);
    expect(largeNode!.height).toBeGreaterThan(smallNode!.height);

    await page.mouse.move(
        smallNode!.x + smallNode!.width / 2,
        smallNode!.y + smallNode!.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
        largeNode!.x + largeNode!.width / 2,
        largeNode!.y + largeNode!.height / 2,
        { steps: 12 },
    );

    await expect(page.locator('[data-slot="alignment-guide-vertical"]')).toHaveCount(1);
    await expect(page.locator('[data-slot="alignment-guide-horizontal"]')).toHaveCount(1);
    await page.mouse.up();
});

test("adapts connection points to the component shape", async ({ page }) => {
    await createProject(page, "Connection points workspace");
    await page.getByRole("button", { name: "Add Server" }).click();

    const node = page.locator(".react-flow__node").first();
    await expect(node.locator(".react-flow__handle")).toHaveCount(12);

    await page.getByRole("button", { name: "Icon above text" }).click();
    await page.getByRole("button", { name: "circle frame" }).click();
    await expect(node.locator(".react-flow__handle")).toHaveCount(4);

    await page.getByRole("button", { name: "none frame" }).click();
    await expect(node.locator(".react-flow__handle")).toHaveCount(12);
});

test("edits a connection label by double-clicking the line", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Edge label workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 160, y: 280 } });
    await source.dragTo(canvas, { targetPosition: { x: 440, y: 280 } });

    const nodes = page.locator(".react-flow__node");
    await page.locator(".react-flow__pane").click({ position: { x: 420, y: 520 } });
    await nodes.nth(0).hover();
    const from = (await nodes.nth(0).locator('[data-handleid="right"]').boundingBox())!;
    const to = (await nodes.nth(1).locator('[data-handleid="left"]').boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
    await page.mouse.up();

    const edge = page.locator(".react-flow__edge");
    await expect(edge).toHaveCount(1);
    const box = (await edge.locator(".react-flow__edge-path").boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    await page.mouse.dblclick(x, y);
    const input = page.getByLabel("Connection label");
    await expect(input).toBeFocused();
    await input.fill("HTTPS");
    await input.press("Enter");
    await expect(input).toHaveCount(0);
    await expect(edge.getByText("HTTPS")).toBeVisible();

    // double-clicking the label itself edits it again; Escape discards
    await edge.getByText("HTTPS").dblclick();
    await expect(input).toHaveValue("HTTPS");
    await input.fill("ignored");
    await input.press("Escape");
    await expect(edge.getByText("HTTPS")).toBeVisible();

    await page.keyboard.press("Control+z");
    await expect(edge.getByText("HTTPS")).toHaveCount(0);
});

test("exports a diagram to a .arko file and imports it back", async ({ page }) => {
    await createProject(page, "Arko file workspace");
    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 160, y: 280 } });
    await source.dragTo(canvas, { targetPosition: { x: 440, y: 280 } });
    await expect(page.locator(".react-flow__node")).toHaveCount(2);

    const [download] = await Promise.all([
        page.waitForEvent("download"),
        (async () => {
            await page.getByRole("button", { name: "Export", exact: true }).click();
            await page.getByRole("button", { name: /^Arko file/ }).click();
        })(),
    ]);
    expect(download.suggestedFilename()).toBe("workflow_diagram.arko");
    const path = await download.path();
    expect(path).toBeTruthy();

    await page.getByLabel("Import Arko file").setInputFiles(path!);
    await expect(page.getByText(/Imported "Workflow diagram"/)).toBeVisible();
    await expect(page.locator(".react-flow__node")).toHaveCount(2);

    // a file that is not an Arko diagram is rejected with a message
    // The diagram that was open before stays hidden in the page
    await page
        .getByRole("main")
        .getByLabel("Import Arko file")
        .setInputFiles({
            name: "bad.arko",
            mimeType: "application/json",
            buffer: Buffer.from("not json"),
        });
    await expect(page.getByText("This file is not a valid Arko file.")).toBeVisible();
});

test("imports a short spec written by an agent and explains mistakes", async ({ page }) => {
    await createProject(page, "Agent spec workspace");
    const spec = {
        format: "arko-spec",
        version: 1,
        title: "Agent diagram",
        nodes: [
            { id: "web", label: "Web", icon: "app-window" },
            { id: "api", label: "Api", icon: "data:postgres-typo" },
        ],
        edges: [{ from: "web", to: "api" }],
    };

    // a wrong icon name is reported with a hint
    await page.getByLabel("Import Arko file").setInputFiles({
        name: "agent.arko",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(spec)),
    });
    await expect(page.getByText(/does not exist/)).toBeVisible();

    spec.nodes[1].icon = "data:postgresql";
    await page.getByLabel("Import Arko file").setInputFiles({
        name: "agent.arko",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(spec)),
    });
    await expect(page.getByText(/Imported "Agent diagram"/)).toBeVisible();
    await expect(page.locator(".react-flow__node")).toHaveCount(2);
});

test("arranges the diagram with one click on Auto layout", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Tidy workspace");
    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 160, y: 220 } });
    await dropNearFirstNode(page, source, { x: 360, y: 300 });

    const nodes = page.locator(".react-flow__node");
    await page.locator(".react-flow__pane").click({ position: { x: 420, y: 760 } });
    await nodes.nth(0).hover();
    const from = (await nodes.nth(0).locator('[data-handleid="right"]').boundingBox())!;
    const to = (await nodes.nth(1).locator('[data-handleid="left"]').boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
    await page.mouse.up();
    await expect(page.locator(".react-flow__edge")).toHaveCount(1);

    const offsetBefore =
        (await nodes.nth(1).boundingBox())!.y - (await nodes.nth(0).boundingBox())!.y;
    expect(Math.abs(offsetBefore)).toBeGreaterThan(40);

    // a short chain of two nodes reads best as a row
    await page.getByRole("button", { name: "Auto layout" }).click();
    await page.waitForTimeout(600); // the canvas glides to fit the result
    const a = (await nodes.nth(0).boundingBox())!;
    const b = (await nodes.nth(1).boundingBox())!;
    expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(1);
    expect(b.x).toBeGreaterThan(a.x + a.width + 40);

    await page.keyboard.press("Control+z");
    const restored = (await nodes.nth(1).boundingBox())!.y - (await nodes.nth(0).boundingBox())!.y;
    expect(Math.abs(restored - offsetBefore)).toBeLessThanOrEqual(1);
});

test("auto layout only arranges the selection when there is one", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Scoped layout workspace");
    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 160, y: 200 } });
    await dropNearFirstNode(page, source, { x: 300, y: 260 });
    await dropNearFirstNode(page, source, { x: -360, y: 0 });

    const nodes = page.locator(".react-flow__node");
    await expect(nodes).toHaveCount(3);
    // The node's transform holds its position on the canvas, whatever the viewport does.
    const thirdPosition = () => nodes.nth(2).evaluate((element) => element.style.transform);
    const thirdBefore = await thirdPosition();
    const secondBefore = (await nodes.nth(1).boundingBox())!;
    const firstBefore = (await nodes.nth(0).boundingBox())!;
    expect(Math.abs(secondBefore.y - firstBefore.y)).toBeGreaterThan(40);

    // select the first two only, then arrange: the third stays put
    await nodes.nth(0).click();
    await nodes.nth(1).click({ modifiers: ["Shift"] });
    await expect(page.locator(".react-flow__node.selected")).toHaveCount(2);
    await page.getByRole("button", { name: "Auto layout" }).hover();
    await expect(page.getByText("Auto layout selection")).toBeVisible();
    await page.getByRole("button", { name: "Auto layout" }).click();
    await page.waitForTimeout(600);

    const secondAfter = (await nodes.nth(1).boundingBox())!;
    const firstAfter = (await nodes.nth(0).boundingBox())!;
    // unconnected, so they were lined up in a row or column; the viewport may have moved
    expect(
        Math.min(Math.abs(secondAfter.x - firstAfter.x), Math.abs(secondAfter.y - firstAfter.y)),
    ).toBeLessThanOrEqual(1);
    expect(await thirdPosition()).toBe(thirdBefore);

    // with nothing selected the whole diagram is arranged
    await page.locator(".react-flow__pane").click({ position: { x: 700, y: 900 } });
    await page.getByRole("button", { name: "Auto layout" }).click();
    await page.waitForTimeout(600);
    await expect(nodes).toHaveCount(3);
});

test("configures and persists a connection edge", async ({ page }) => {
    // wide viewport: close-together nodes would stack the reconnect anchors on the segment handle
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Connection edge workspace");

    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 160, y: 280 } });
    await source.dragTo(canvas, { targetPosition: { x: 440, y: 280 } });

    const nodes = page.locator(".react-flow__node");
    await page.locator(".react-flow__pane").click({ position: { x: 420, y: 520 } });
    await nodes.nth(0).hover();
    const sourceHandle = nodes.nth(0).locator('[data-handleid="right"]');
    const targetHandle = nodes.nth(1).locator('[data-handleid="left"]');
    const sourceBounds = await sourceHandle.boundingBox();
    const targetBounds = await targetHandle.boundingBox();
    expect(sourceBounds).not.toBeNull();
    expect(targetBounds).not.toBeNull();

    await page.mouse.move(
        sourceBounds!.x + sourceBounds!.width / 2,
        sourceBounds!.y + sourceBounds!.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
        targetBounds!.x + targetBounds!.width / 2,
        targetBounds!.y + targetBounds!.height / 2,
        { steps: 12 },
    );
    await page.mouse.up();

    const edge = page.locator(".react-flow__edge");
    await expect(edge).toHaveCount(1);
    await edge.locator(".react-flow__edge-interaction").click({ force: true });
    await expect(
        page.locator("span.text-foreground", { hasText: /^Configuration$/ }),
    ).toBeVisible();

    for (const [name, option] of [
        ["Start multiplicity", "1"],
        ["End multiplicity", "1..*"],
    ]) {
        await page.getByRole("combobox", { name }).click();
        await page.getByRole("option", { name: option, exact: true }).click();
    }
    await expect(edge.locator("text")).toHaveText(["1", "1..*"]);
    await page.getByRole("button", { name: "Smooth Step connection shape" }).click();
    const segmentHandle = page.locator("[data-edge-segment-handle]").first();
    await expect(segmentHandle).toBeVisible();
    const path = edge.locator(".react-flow__edge-path");
    const originalPath = await path.getAttribute("d");
    const handleBounds = await segmentHandle.boundingBox();
    expect(handleBounds).not.toBeNull();
    await page.mouse.move(
        handleBounds!.x + handleBounds!.width / 2,
        handleBounds!.y + handleBounds!.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
        handleBounds!.x + handleBounds!.width / 2,
        handleBounds!.y + handleBounds!.height / 2 + 64,
        { steps: 8 },
    );
    await page.mouse.up();
    await expect(path).not.toHaveAttribute("d", originalPath!);

    const label = page.getByRole("textbox", { name: "Label Text" });
    await label.fill("HTTPS");
    await label.blur();
    await page.getByRole("button", { name: "blue connection color preset" }).click();
    await page.getByRole("button", { name: "Straight connection shape" }).click();
    await page.getByRole("combobox", { name: "Connection line style" }).click();
    await page.getByRole("option", { name: "Dashed" }).click();
    await page.getByRole("combobox", { name: "Start marker" }).click();
    await page.getByRole("option", { name: "Diamond", exact: true }).click();
    await page.getByRole("combobox", { name: "End marker" }).click();
    await page.getByRole("option", { name: "Circle" }).click();
    await expect(page.getByRole("textbox", { name: "Animation text" })).toHaveCount(0);
    await page.getByRole("button", { name: "Text animation" }).click();
    const animationText = page.getByRole("textbox", { name: "Animation text" });
    await animationText.fill("JSON");
    await animationText.blur();

    await expect(page.locator("animateMotion")).toHaveCount(1);
    await expect(page.locator("svg text").filter({ hasText: "HTTPS" })).toBeVisible();
    await expect(page.locator("svg text").filter({ hasText: "JSON" })).toBeVisible();

    // "Only dash" moves the dashes of the line itself instead of a carrier.
    await page.getByRole("button", { name: "Only dash animation" }).click();
    await expect(page.locator(".arko-edge-flow")).toHaveCount(1);
    await expect(page.locator("animateMotion")).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Animation text" })).toHaveCount(0);
    await page.getByRole("button", { name: "Text animation" }).click();
    await expect(page.locator("animateMotion")).toHaveCount(1);

    await page.waitForTimeout(350);
    await page.reload();
    await expect(page.getByRole("textbox", { name: "Label Text" })).toHaveValue("HTTPS");
    await expect(page.getByRole("button", { name: "Text animation" })).toHaveAttribute(
        "aria-pressed",
        "true",
    );
    await expect(page.getByRole("textbox", { name: "Animation text" })).toHaveValue("JSON");
    await expect(page.getByRole("combobox", { name: "End multiplicity" })).toContainText("1..*");
    await page.getByRole("button", { name: "Smooth Step connection shape" }).click();
    await expect(page.locator("[data-edge-segment-handle]")).not.toHaveCount(0);
});

test("drags a canvas node from its title", async ({ page }) => {
    await createProject(page, "Canvas drag workspace");
    await page.getByRole("button", { name: "Add Server" }).click();

    const node = page.locator(".react-flow__node").filter({ hasText: "Server" });
    const title = node.locator("p", { hasText: "Server" });
    const nodeBefore = await node.boundingBox();
    const titleBox = await title.boundingBox();

    expect(nodeBefore).not.toBeNull();
    expect(titleBox).not.toBeNull();

    await page.mouse.move(titleBox!.x + titleBox!.width / 2, titleBox!.y + titleBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(titleBox!.x + titleBox!.width / 2 + 96, titleBox!.y + 64, {
        steps: 8,
    });
    await page.mouse.up();

    const nodeAfter = await node.boundingBox();
    expect(nodeAfter).not.toBeNull();
    expect(nodeAfter!.x).toBeGreaterThan(nodeBefore!.x + 40);
});

async function renameOnlyDiagram(page: import("@playwright/test").Page, title: string) {
    await diagramSwitcher(page).click();
    await page.getByRole("menuitem", { name: /Workflow diagram/ }).hover();
    await page.getByRole("button", { name: "Rename Workflow diagram" }).click();
    await page.getByRole("textbox", { name: "Workflow name" }).fill(title);
    await page.getByRole("button", { name: "Save name" }).click();
    await expect(diagramSwitcher(page)).toContainText(title);
}

test("searches and switches between diagrams", async ({ page }) => {
    await createProject(page, "Architecture workspace");
    await renameOnlyDiagram(page, "First diagram");
    await diagramSwitcher(page).click();
    await page.getByRole("menuitem", { name: "New diagram" }).click();
    await expect(diagramSwitcher(page)).toContainText("Workflow diagram");
    await diagramSwitcher(page).click();
    await page.locator('input[placeholder="Search diagrams…"]:visible').fill("First");
    await page.getByRole("menuitem", { name: /First diagram/ }).click();
    await expect(diagramSwitcher(page)).toContainText("First diagram");

    await diagramSwitcher(page).click();
    await page.getByRole("menuitem", { name: /First diagram/ }).hover();
    await page.getByRole("button", { name: "Rename First diagram" }).click();
    await page.getByRole("textbox", { name: "Workflow name" }).fill("System context");
    await page.getByRole("button", { name: "Save name" }).click();
    await expect(diagramSwitcher(page)).toContainText("System context");
    await page.waitForTimeout(350);
    await page.reload();
    await expect(diagramSwitcher(page)).toContainText("System context");
});

test("deletes diagrams from the switcher", async ({ page }) => {
    await createProject(page, "Delete diagram workspace");
    await renameOnlyDiagram(page, "First diagram");
    await diagramSwitcher(page).click();
    await page.getByRole("menuitem", { name: "New diagram" }).click();
    await expect(diagramSwitcher(page)).toContainText("Workflow diagram");

    // delete the diagram that is currently open: the editor moves to the other one
    await diagramSwitcher(page).click();
    await page.getByRole("menuitem", { name: /Workflow diagram/ }).hover();
    await page.getByRole("button", { name: "Delete Workflow diagram" }).click();
    await page.getByRole("button", { name: "Delete diagram" }).click();
    await expect(diagramSwitcher(page)).toContainText("First diagram");
    await page.waitForTimeout(350);
    await page.reload();
    await diagramSwitcher(page).click();
    await expect(page.getByRole("menuitem", { name: /Workflow diagram/ })).toHaveCount(0);

    // the last remaining diagram cannot be deleted
    await expect(page.getByRole("button", { name: "Delete First diagram" })).toBeDisabled();
});

test("keeps the editor usable on a mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await createProject(page, "Mobile workspace");

    await expect(page.locator(".react-flow")).toBeVisible();
    await expect(page.locator(".react-flow__node")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add Server" })).toHaveCount(0);
});

test("toggles between light and dark themes", async ({ page }) => {
    await createProject(page, "Theme toggle");

    const html = page.locator("html");
    await page.getByRole("button", { name: "Toggle theme" }).click();
    const first = await html.evaluate((element) => element.classList.contains("dark"));
    await page.getByRole("button", { name: "Toggle theme" }).click();
    const second = await html.evaluate((element) => element.classList.contains("dark"));

    expect(second).toBe(!first);
});

test("picks a node icon from the icon grid", async ({ page }) => {
    await createProject(page, "Icon grid");
    await page.getByRole("button", { name: "Add Server" }).click();

    await page.getByRole("button", { name: "Choose component icon" }).click();
    await expect(page.getByText("Select an icon", { exact: true })).toBeVisible();

    await page.getByRole("textbox", { name: "Search icons" }).fill("openai");
    await expect(page.getByRole("button", { name: "OpenAI", exact: true })).toBeVisible();
    await page.getByRole("textbox", { name: "Search icons" }).fill("");

    await page.getByRole("textbox", { name: "Search icons" }).fill("ec2");
    await page.getByRole("button", { name: "Amazon EC2", exact: true }).click();

    await expect(page.getByText("Select an icon", { exact: true })).toBeHidden();
    await expect(page.getByRole("button", { name: "Choose component icon" })).toContainText(
        "Amazon EC2",
    );
});

test("chooses the auto layout direction from the options menu", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Directed workspace");
    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 160, y: 220 } });
    await dropNearFirstNode(page, source, { x: 360, y: 300 });

    const nodes = page.locator(".react-flow__node");
    await page.locator(".react-flow__pane").click({ position: { x: 420, y: 760 } });
    await nodes.nth(0).hover();
    const from = (await nodes.nth(0).locator('[data-handleid="right"]').boundingBox())!;
    const to = (await nodes.nth(1).locator('[data-handleid="left"]').boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
    await page.mouse.up();
    await expect(page.locator(".react-flow__edge")).toHaveCount(1);

    await page.getByRole("button", { name: "Layout options" }).click();
    await page.getByRole("button", { name: "Vertical", exact: true }).click();
    await page.getByRole("button", { name: "Auto layout", exact: true }).click();
    await page.waitForTimeout(600);
    const a = (await nodes.nth(0).boundingBox())!;
    const b = (await nodes.nth(1).boundingBox())!;
    expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(1);
    expect(b.y).toBeGreaterThan(a.y + a.height + 20);
});

test("exports the diagram as PNG, SVG and PDF", async ({ page }) => {
    await createProject(page, "Image export workspace");
    const source = page.getByRole("button", { name: "Add Server" });
    const canvas = page.locator(".react-flow");
    await source.dragTo(canvas, { targetPosition: { x: 160, y: 280 } });
    await source.dragTo(canvas, { targetPosition: { x: 440, y: 280 } });
    await expect(page.locator(".react-flow__node")).toHaveCount(2);

    for (const [label, extension, signature] of [
        ["PNG image", "png", "\x89PNG"],
        ["SVG vector", "svg", "<svg"],
        ["PDF document", "pdf", "%PDF-1.4"],
    ] as const) {
        const [download] = await Promise.all([
            page.waitForEvent("download"),
            (async () => {
                await page.getByRole("button", { name: "Export", exact: true }).click();
                await page.getByRole("button", { name: new RegExp(`^${label}`) }).click();
            })(),
        ]);
        expect(download.suggestedFilename()).toBe(`workflow_diagram.${extension}`);
        const content = (await readFile((await download.path())!)).toString("latin1");
        expect(content.startsWith(signature)).toBe(true);
        if (extension === "pdf") expect(content).toContain("/DCTDecode");
    }
});

test("keeps cylinder rims stable when extending the body", async ({ page }) => {
    await page.setViewportSize({ width: 1800, height: 1000 });
    await createProject(page, "Cylinder geometry");
    for (const [name, axis, handle] of [
        ["Database", "height", ".bottom:not(.left,.right)"],
        ["Queue shape", "width", ".right:not(.top,.bottom)"],
    ] as const) {
        await page.getByRole("button", { name: `Add ${name}`, exact: true }).click();
        const node = page.locator(".react-flow__node-shape.selected");
        const rim = node.locator("svg g path").last();
        const initial = (await node.boundingBox())![axis];
        const depth = (await rim.boundingBox())![axis];
        const grip = (await node.locator(`.react-flow__resize-control${handle}`).boundingBox())!;
        const x = grip.x + grip.width / 2;
        const y = grip.y + grip.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + (axis === "width" ? 300 : 0), y + (axis === "height" ? 300 : 0), {
            steps: 12,
        });
        await page.mouse.up();
        await expect
            .poll(async () => (await node.boundingBox())![axis])
            .toBeGreaterThan(initial * 2);
        await expect.poll(async () => (await rim.boundingBox())![axis]).toBeCloseTo(depth, 0);
        await page.keyboard.press("Delete");
        await expect(node).toHaveCount(0);
    }
});

test("adds database and queue cylinders from Advance and restores their labels", async ({
    page,
}) => {
    await createProject(page, "Storage shapes");
    const search = page.getByLabel("Search nodes");
    for (const [kind, name] of [
        ["Database", "Orders"],
        ["Queue", "Events"],
    ]) {
        await search.fill(kind);
        const add = page.getByRole("button", {
            name: kind === "Queue" ? "Add Queue shape" : "Add Database",
            exact: true,
        });
        await add.click();
        const shape = page.locator(".react-flow__node-shape").getByLabel(kind, { exact: true });
        await expect(shape.locator("svg > g > path")).toHaveCount(2);
        await shape.dblclick();
        const input = page.getByLabel(`${kind} text`);
        await input.fill(name);
        await input.blur();
        await expect(page.getByLabel(`${kind}: ${name}`)).toBeVisible();
    }
    // Allow the editor's debounced save to finish before reloading.
    await page.waitForTimeout(800);
    await page.reload();
    await expect(page.getByLabel("Database: Orders")).toBeVisible();
    await expect(page.getByLabel("Queue: Events")).toBeVisible();
});

test("adds text and shapes, edits them, and keeps them after a reload", async ({ page }) => {
    await page.setViewportSize({ width: 1800, height: 900 });
    await createProject(page, "Annotated diagram");
    const canvas = page.locator(".react-flow");
    const box = (await canvas.boundingBox())!;

    // The Text tool places a text box where the canvas is clicked and opens it for typing.
    await page.getByRole("button", { name: "Content", exact: true }).click();
    await canvas.click({ position: { x: 100, y: 120 } });
    await page.getByLabel("Content text").fill("Edge layer");
    await page.getByLabel("Content text").blur();
    await expect(page.getByLabel("Content: Edge layer")).toBeVisible();

    for (const [index, kind] of ["Circle", "Rectangle", "Diamond"].entries()) {
        await page.getByRole("button", { name: `Add ${kind}`, exact: true }).dragTo(canvas, {
            targetPosition: { x: 140 + index * 240, y: box.height / 2 },
        });
    }
    await expect(page.locator(".react-flow__node-shape")).toHaveCount(4);

    // Double-clicking a shape edits its text in place.
    const rectangle = page.getByLabel("Rectangle", { exact: true });
    await rectangle.dblclick();
    await page.getByLabel("Rectangle text").fill("Retry queue");
    await page.getByLabel("Rectangle text").blur();
    await expect(page.getByLabel("Rectangle: Retry queue")).toBeVisible();

    // The inspector restyles the selected shape.
    await page.getByRole("button", { name: "Add Circle" }).click();
    await page.getByRole("button", { name: "Circle shape" }).click();
    await expect(page.getByLabel("Circle shape")).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Hexagon shape" }).click();
    await expect(page.getByLabel("Hexagon", { exact: true })).toBeVisible();

    // Every inspector toggle uses the shared tooltip, never the browser's plain title bubble.
    const circleToggle = page.getByRole("button", { name: "Circle shape" });
    await circleToggle.hover();
    await expect(page.locator('[data-slot="tooltip-content"][data-open]')).toHaveText("Circle");
    await expect(circleToggle).not.toHaveAttribute("title", /.+/);
    await expect(
        page.locator("span.text-foreground", { hasText: /^Configuration$/ }),
    ).toBeVisible();

    // Bold is a single "B" toggle next to the text color.
    const bold = page.getByRole("button", { name: "Bold", exact: true });
    await expect(bold).toHaveAttribute("aria-pressed", "false");
    await bold.click();
    await expect(bold).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("switch", { name: "Bold" })).toHaveCount(0);

    // Shapes can switch between each other but never into text, and have border options.
    await expect(page.getByRole("button", { name: "Text shape" })).toHaveCount(0);
    await page.getByRole("button", { name: "red color preset" }).click();
    await page.getByRole("combobox", { name: "Border style" }).click();
    await page.getByRole("option", { name: "Dashed" }).click();
    await page.getByRole("combobox", { name: "Border width" }).click();
    await page.getByRole("option", { name: "3px" }).click();
    // Shadow and transparent are icon toggles beside the border selects and the fill color.
    const useShadow = page.getByRole("button", { name: "Use shadow" });
    await useShadow.click();
    await expect(useShadow).toHaveAttribute("aria-pressed", "true");
    const useTransparent = page.getByRole("button", { name: "Use transparent" });
    await useTransparent.click();
    await expect(useTransparent).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("switch", { name: "Use shadow" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Choose fill" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Choose color" })).toBeVisible();

    // Shapes persist across a reload.
    await page.waitForTimeout(800);
    await page.reload();
    await expect(page.locator(".react-flow__node-shape")).toHaveCount(5);
    await expect(page.getByLabel("Rectangle: Retry queue")).toBeVisible();
});

test("advanced diagram table constraints and a self reference survive reload", async ({ page }) => {
    await page.setViewportSize({ width: 1800, height: 1000 });
    await createProject(page, "Reporting tree");
    await page.getByRole("textbox", { name: "Search nodes" }).fill("Table");
    await page.getByRole("button", { name: "Add Table", exact: true }).click();
    const table = page.locator(".react-flow__node-component");
    await table.getByRole("button", { name: "Add column" }).click();
    await table.getByLabel("New column").fill("parent_id uuid");
    await table.getByLabel("New column").press("Enter");
    await table.getByLabel("New column").press("Escape");
    await expect(page.getByRole("button", { name: "Indexes", exact: true })).toHaveCount(0);
    const indexes = table.getByRole("button", { name: "Manage indexes" });
    await indexes.click();
    await page.getByRole("button", { name: "Add index" }).click();
    const create = page.getByRole("dialog", { name: "Create index" });
    await page.getByLabel("Index name").fill("idx_parent");
    await expect(create.getByRole("button", { name: "Save" })).toBeDisabled();
    await create.getByRole("combobox", { name: "Index columns" }).click();
    await page.getByRole("option", { name: "parent_id", exact: true }).click();
    await page.getByRole("option", { name: "id", exact: true }).click();
    await page.keyboard.press("Escape");
    await create.getByRole("switch", { name: "Unique" }).click();
    await create.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("parent_id, id", { exact: true })).toBeVisible();
    const edit = page.getByRole("button", { name: "Edit index idx_parent" });
    await edit.click();
    const editor = page.getByRole("dialog", { name: "Edit index" });
    await editor.getByLabel("Index name").fill("discarded");
    await editor.getByRole("button", { name: "Cancel" }).click();
    await expect(edit).toBeVisible();
    await page
        .getByRole("dialog", { name: "Indexes" })
        .getByRole("button", { name: "Close" })
        .click();
    await page.locator(".react-flow__pane").click({ position: { x: 460, y: 740 } });
    const rows = table.locator("[data-column-id]");
    const start = rows.filter({ hasText: "parent_id" });
    await start.hover();
    const handle = start.locator(".react-flow__handle-right");
    await handle.hover();
    await page.mouse.down();
    await rows.first().hover();
    await rows.first().locator(".react-flow__handle-right").hover();
    await page.mouse.up();
    const edge = page.locator(".react-flow__edge");
    await expect(edge).toHaveCount(1);
    await edge.locator(".react-flow__edge-interaction").dispatchEvent("click");
    await page.getByLabel("Foreign key name").fill("fk_parent");
    await page.getByRole("combobox", { name: "On delete" }).click();
    await page.getByRole("option", { name: "Set null" }).click();
    await page.waitForTimeout(850);
    await page.reload();
    await expect(edge).toHaveCount(1);
    await edge.locator(".react-flow__edge-interaction").dispatchEvent("click");
    await expect(page.getByLabel("Foreign key name")).toHaveValue("fk_parent");
    await expect(page.getByRole("combobox", { name: "On delete" })).toContainText("Set null");
    await table.getByText("Table", { exact: true }).click();
    await page.getByRole("button", { name: "Hide configuration panel" }).click();
    await indexes.click();
    await edit.click();
    await expect(editor.getByLabel("Index name")).toHaveValue("idx_parent");
    await expect(editor.getByRole("switch", { name: "Unique" })).toBeChecked();
    await editor.getByRole("button", { name: "Remove id", exact: true }).click();
    await editor.getByLabel("Index name").fill("idx_tree");
    await editor.getByRole("button", { name: "Save" }).click();
    await page.getByRole("button", { name: "Delete index idx_tree" }).click();
    await expect(page.getByText("No indexes yet.")).toBeVisible();
});

test("advanced diagram structured methods with generic parameters", async ({ page }) => {
    await createProject(page, "Generic types");
    await page.getByRole("textbox", { name: "Search nodes" }).fill("Class");
    await page.getByRole("button", { name: "Add Class", exact: true }).click();
    const node = page.locator("[data-component-node-id]");
    await expect(page.getByLabel("Class name")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Validation/ })).toHaveCount(0);
    await expect(page.getByText("Class definition", { exact: true })).toHaveCount(0);
    await node.getByRole("button", { name: "Add method" }).click();
    await node.getByLabel("New method").fill("find(): T");
    await node.getByLabel("New method").press("Enter");
    await node.getByLabel("New method").press("Escape");
    await node.getByText("find(): T").hover();
    await node.getByRole("button", { name: "Edit method find" }).click();
    const editor = page.getByRole("dialog", { name: "Edit method" });
    await editor.getByText("Edit structured fields").click();
    await editor.getByLabel("Generic types").fill("T, K");
    await editor.getByText("Add parameter").click();
    await editor.getByLabel("Parameter 1 name").fill("key");
    await editor.getByLabel("Parameter 1 type").fill("K");
    await editor.getByText("async", { exact: true }).click();
    await editor.getByText("Save", { exact: true }).click();
    await expect(node).toContainText("async find<T, K>(key: K): T");
    await page.waitForTimeout(850);
    await page.reload();
    await expect(node).toContainText("async find<T, K>(key: K): T");
});

test("builds database tables and links them with crow's foot markers", async ({ page }) => {
    await page.setViewportSize({ width: 1900, height: 1000 });
    await createProject(page, "Database workspace");
    await page.getByRole("textbox", { name: "Search nodes" }).fill("Table");
    const item = page.getByRole("button", { name: "Add Table", exact: true });
    const canvas = page.locator(".react-flow");
    await item.dragTo(canvas, { targetPosition: { x: 200, y: 300 } });
    await dropNearFirstNode(page, item, { x: 480, y: 0 });
    const tables = page.locator(".react-flow__node-component");
    await expect(tables).toHaveCount(2);
    const users = tables.nth(0);
    const row = (table: typeof users, name: string) =>
        table.locator("[data-column-id]").filter({ hasText: name });
    await expect(users).toContainText("id");
    await expect(users.getByLabel("Primary key")).toBeVisible();

    // rename from the inspector, then add a column with a type picked from the menu
    await users.getByText("Table", { exact: true }).click();
    const tableName = page.getByLabel("Table name");
    await expect(tableName).toBeVisible();
    await expect(page.getByRole("button", { name: /^(Validation|Primary key)$/ })).toHaveCount(0);
    await tableName.fill("users");
    await tableName.press("Enter");
    await expect(users).toContainText("users");

    // columns are typed in one line each, "name type flags"; Enter opens the next one
    await users.getByRole("button", { name: "Add column" }).click();
    await users.getByLabel("New column").fill("email text nn uq");
    await users.getByLabel("New column").press("Enter");
    await expect(users.getByLabel("New column")).toBeFocused();
    await expect(users.getByLabel("New column")).toHaveValue("");
    await users.getByLabel("New column").fill("location geography(Point) fk");
    await users.getByLabel("New column").press("Enter");
    await users.getByLabel("New column").press("Escape");
    await expect(users.getByLabel("New column")).toHaveCount(0);
    await expect(users).toContainText("email");
    await expect(users).toContainText("NN");
    await expect(users).toContainText("UQ");
    await expect(users).toContainText("geography(Point)");
    await expect(users.getByLabel("Foreign key")).toBeVisible();

    // the full editor picks a type from the menu and adds a default and a note
    await row(users, "email").hover();
    await users.getByRole("button", { name: "Edit column email" }).click();
    const dialog = page.getByRole("dialog", { name: "Edit column" });
    const generation = dialog.locator('[data-slot="toggle-group"][aria-label="Generation"]');
    const choices = generation.getByRole("button");
    await expectSingleRow(choices, 5);
    for (const name of ["Identity", "Auto increment", "Sequence", "Generated column", "None"]) {
        const option = generation.getByRole("button", { name, exact: true });
        await option.click();
        await expect(option).toHaveAttribute("aria-pressed", "true");
        await expect(dialog.getByLabel("Generation options")).toHaveCount(name === "None" ? 0 : 1);
    }
    await expect(dialog).toBeVisible();
    await expect
        .poll(async () => {
            const table = await users.boundingBox();
            const editor = await dialog.boundingBox();
            return (
                table &&
                editor &&
                (editor.x >= table.x + table.width || editor.x + editor.width <= table.x)
            );
        })
        .toBe(true);
    await dialog.getByLabel("Column name").fill("discarded");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toHaveCount(0);
    await users.getByRole("button", { name: "Edit column email" }).click();
    await expect(dialog.getByLabel("Column name")).toHaveValue("email");
    await dialog.getByRole("button", { name: "Choose column type" }).click();
    await page.getByRole("menuitem", { name: "varchar(255)" }).click();
    await expect(dialog.getByLabel("Column type", { exact: true })).toHaveValue("varchar(255)");
    await dialog.getByLabel("Value", { exact: true }).fill("''");
    await dialog.getByLabel("Column note").fill("Used to sign in.");
    await dialog.getByLabel("Column note").press("Enter");
    await expect(dialog).toHaveCount(0);
    await expect(users).toContainText("varchar(255)");
    await expect(users.getByLabel("Has note")).toBeVisible();

    // edit a whole column inline, then fold the table to its header and open it again
    await users.getByText("location", { exact: true }).dblclick();
    const inline = users.getByLabel("Inline column");
    await expect(inline).toHaveValue("location geography(Point) fk");
    await inline.fill("home geography(Point) fk nn");
    await inline.press("Enter");
    await expect(users.getByText("home", { exact: true })).toBeVisible();
    await expect(row(users, "home")).toContainText("NN");
    const expanded = (await users.boundingBox())!.height;
    await users.getByRole("button", { name: "Collapse table" }).click();
    await expect(users.getByText("email")).toHaveCount(0);
    await users.getByRole("button", { name: "Expand table" }).click();
    await expect(users.getByText("email")).toBeVisible();
    expect(Math.round((await users.boundingBox())!.height)).toBe(Math.round(expanded));

    // a connection runs from a column row to a column row, as in a physical ERD
    await page.locator(".react-flow__pane").click({ position: { x: 420, y: 840 } });
    const idRow = row(users, "id").first();
    const otherRow = row(tables.nth(1), "created_at");
    await idRow.hover();
    const from = (await idRow.locator(".react-flow__handle-right").boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await otherRow.hover();
    const to = (await otherRow.locator(".react-flow__handle-left").boundingBox())!;
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
    await page.mouse.up();
    const edge = page.locator(".react-flow__edge");
    await expect(edge).toHaveCount(1);
    const path = edge.locator(".react-flow__edge-path");
    // the line leaves level with the id row and arrives level with the created_at row
    const expectOnRows = async () => {
        // the line settles a moment after a table is expanded again
        await expect
            .poll(async () => {
                const line = (await path.boundingBox())!;
                const [a, b] = [(await idRow.boundingBox())!, (await otherRow.boundingBox())!];
                const top = Math.min(a.y + a.height / 2, b.y + b.height / 2);
                const bottom = Math.max(a.y + a.height / 2, b.y + b.height / 2);
                // the box includes the crow's feet (8px either side); rows are 28px apart
                return Math.max(Math.abs(line.y - top), Math.abs(line.y + line.height - bottom));
            })
            .toBeLessThanOrEqual(12);
    };
    await expectOnRows();

    // joining a key to a plain column makes a one-to-many relationship on its own: crow's feet
    // at both ends, and the referencing column becomes a foreign key
    await expect(path).toHaveAttribute("marker-start", /url\(#/);
    await expect(path).toHaveAttribute("marker-end", /url\(#/);
    await expect(edge.locator('marker[viewBox="0 0 24 16"]')).toHaveCount(2);
    await expect(otherRow.getByLabel("Foreign key")).toBeVisible();

    // selecting the relationship lights up the two columns it joins
    await edge.locator(".react-flow__edge-interaction").dispatchEvent("click");
    await expect(idRow).toHaveAttribute("data-highlighted", "true");
    await expect(otherRow).toHaveAttribute("data-highlighted", "true");
    const relationship = page.getByRole("combobox", { name: "Relationship" });
    await expect(relationship).toContainText("One to many");
    await relationship.click();
    await page.getByRole("option", { name: "One to one" }).click();
    await expect(relationship).toContainText("One to one");
    await relationship.click();
    await page.getByRole("option", { name: "One to many" }).click();
    await expect(relationship).toContainText("One to many");

    // moving the id column down takes the connection along
    await users.getByText("users", { exact: true }).click();
    await users.getByRole("button", { name: "Move column id" }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(users.locator("[data-column-id]").nth(1)).toContainText("id");
    await page.locator(".react-flow__pane").click({ position: { x: 420, y: 840 } });
    await expectOnRows();

    await page.waitForTimeout(750);
    await page.reload();
    await expect(page.locator(".react-flow__node-component").first()).toContainText("users");
    await expect(page.locator(".react-flow__node-component").first()).toContainText(
        "geography(Point)",
    );
    // both ends still draw crow's feet: they are the only 24 x 16 markers
    await expect(page.locator('.react-flow__edge marker[viewBox="0 0 24 16"]')).toHaveCount(2);
    await expectOnRows();

    // a folded table keeps the connection; deleting the column removes it
    await users.getByRole("button", { name: "Collapse table" }).click();
    await expect(edge).toHaveCount(1);
    await users.getByRole("button", { name: "Expand table" }).click();
    await expectOnRows();
    await users.getByText("users", { exact: true }).click();
    await idRow.hover();
    await users.getByRole("button", { name: "Delete column id" }).click();
    await expect(edge).toHaveCount(0);
});

test("switches the theme from the home page", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");

    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
});

test("draws and edits a sequence with the mouse", async ({ page }) => {
    test.slow();
    await createProject(page, "Sequence workspace");
    await page.getByRole("button", { name: "Add Sequence" }).click();

    const node = page.locator(".react-flow__node-sequence");
    const rows = node.locator("ul li");
    const messages = node.locator('[data-sequence-kind="message"]');
    const lifelines = node.locator('[data-sequence-kind="lifeline"]');
    await expect(rows).toHaveCount(4);
    // The canvas settles on its new frame before any pointer position is read
    await page.waitForTimeout(600);

    const center = async (target: import("@playwright/test").Locator) => {
        const box = (await target.boundingBox())!;
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    const drag = async (from: { x: number; y: number }, to: { x: number; y: number }) => {
        await page.mouse.move(from.x, from.y);
        await page.mouse.down();
        await page.mouse.move(to.x, to.y, { steps: 8 });
        await page.mouse.up();
    };

    const label = await center(node.getByText("GET /items", { exact: true }));
    await page.mouse.dblclick(label.x, label.y);
    const input = node.getByRole("textbox", { name: "Message label" });
    await input.fill("GET /orders");
    await input.press("Enter");
    await expect(rows.nth(1)).toHaveText("Web App to API: GET /orders");

    const first = await center(messages.first());
    const last = (await messages.last().boundingBox())!;
    await drag(first, { x: first.x, y: last.y + last.height + 8 });
    await expect(rows.last()).toHaveText("User to Web App: Open page");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(rows.first()).toHaveText("User to Web App: Open page");

    await node.locator("[data-sequence-title]").click();
    await expect(lifelines).toHaveCount(3);
    const from = (await lifelines.first().boundingBox())!;
    const to = (await lifelines.last().boundingBox())!;
    const bottom = from.y + from.height - 6;
    await drag({ x: from.x + from.width / 2, y: bottom }, { x: to.x + to.width / 2, y: bottom });
    await expect(rows).toHaveCount(5);
    await node.getByRole("textbox", { name: "Message label" }).press("Enter");

    await messages.first().click();
    await page.keyboard.press("Delete");
    await expect(rows).toHaveCount(4);
    await expect(node).toHaveCount(1);

    await node.locator("[data-sequence-title]").click();
    await node.getByRole("button", { name: "Add new item" }).click();
    await page.getByRole("button", { name: "Sequence Item", exact: true }).dblclick();
    const name = page.getByRole("textbox", { name: "Item name" });
    await name.fill("Orders DB");
    await name.press("Enter");
    const selection = page.getByRole("region", { name: "Selection" });
    await selection.getByRole("button", { name: "Database" }).click();
    await expect(node.locator('[data-shape="database"]')).toHaveText("Orders DB");
    const iconChoice = selection.getByRole("button", { name: "Icon", exact: true });
    await iconChoice.click();
    await expect(node.locator('[data-shape="database"] svg')).toHaveCount(2);
    await selection.getByRole("button", { name: "No icon" }).click();
    await expect(iconChoice).toHaveAttribute("aria-pressed", "false");
    await expect(selection.getByRole("button", { name: "Choose component icon" })).toHaveCount(0);
    await expect(node.locator('[data-shape="database"] svg')).toHaveCount(1);

    await page.waitForTimeout(600);
    await page.reload();
    await expect(rows).toHaveCount(4);
    await expect(rows.first()).toHaveText("Web App to API: GET /orders");
    await expect(node.locator('[data-shape="database"]')).toHaveText("Orders DB");

    // Shift picks a run of messages that one fragment then goes around
    await page.waitForTimeout(600);
    await node.locator("[data-sequence-title]").click();
    await messages.nth(0).click();
    await messages.nth(1).click({ modifiers: ["Shift"] });
    await page.getByRole("button", { name: "Wrap in fragment" }).first().click();
    await page.getByRole("button", { name: "Loop", exact: true }).last().click();
    await expect(node.getByText("loop", { exact: true })).toBeVisible();

    await node.locator("[data-sequence-title]").click();
    await page.getByRole("button", { name: "Mermaid code" }).first().click();
    const code = page.getByRole("textbox", { name: "Mermaid code" });
    await expect(code).toHaveValue(/participant OrdersDB@\{ "type": "database" \} as Orders DB/);
    await code.fill("sequenceDiagram\n  nonsense");
    await expect(page.getByText("Line 2: Syntax is not valid")).toBeVisible();
    await expect(node.getByText("loop", { exact: true })).toBeVisible();
    await code.fill(
        'sequenceDiagram\n  %% palette blue\n  actor U as User\n  participant Q@{ "type": "queue" }\n  U->>Q: publish',
    );
    await expect(rows).toHaveText(["User to Q: publish"]);
    await expect(node.locator('[data-shape="queue"]')).toHaveText("Q");

    // Both panels can be dragged wider
    for (const [name, way] of [
        ["Resize component library", 1],
        ["Resize configuration panel", -1],
    ] as const) {
        const handle = page.getByRole("separator", { name });
        await expect(handle).toHaveCSS("cursor", "col-resize");
        const start = await center(handle);
        await drag(start, { x: start.x + 30 * way, y: start.y });
        await expect(handle).toHaveAttribute("aria-valuenow", "410");
    }

    // Tab indents inside the code and the typing stays while the diagram follows
    await code.press("ControlOrMeta+End");
    await code.press("Enter");
    const indented = await code.inputValue();
    await code.press("Tab");
    await code.press("Backspace");
    await expect(code).toHaveValue(indented);
    await code.press("Tab");
    await code.pressSequentially("Q-->>U: done");
    await expect(rows).toHaveText(["User to Q: publish", "Q to User: done"]);
    await expect(code).toHaveValue(/\n {4}Q-->>U: done$/);

    // A new block gets its end so the diagram can follow at once
    await code.press("Enter");
    await code.pressSequentially("loop retry");
    await code.press("Enter");
    await code.pressSequentially("U->>Q: again");
    await expect(code).toHaveValue(/loop retry\n +U->>Q: again\n +end$/);
    await expect(node.getByText("loop", { exact: true })).toBeVisible();
});

test("keeps an empty frame with its icon across a reload", async ({ page }) => {
    await createProject(page, "Frame workspace");
    await page.getByRole("button", { name: "Add Frame" }).click();
    const frame = page.locator(".react-flow__node-group");
    await expect(frame).toContainText("Frame");

    await page.getByRole("button", { name: "Icon", exact: true }).click();
    await page.getByLabel("Label Text").fill("Cloudflare");
    await page.getByLabel("Label Text").press("Enter");
    await expect(frame).toContainText("Cloudflare");
    await expect(frame.locator("svg.lucide-box")).toBeVisible();

    // Saving happens shortly after the last change
    await page.waitForTimeout(1500);
    await page.reload();
    await expect(frame.locator("svg.lucide-box")).toBeVisible();
});
