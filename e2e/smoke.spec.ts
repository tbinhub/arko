import { expect, test } from "@playwright/test";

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

test("opens the local projects workspace", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Get Started" }).click();
    await expect(page).toHaveURL("/projects");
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

function diagramSwitcher(page: import("@playwright/test").Page) {
    return page.locator('header [data-slot="dropdown-menu-trigger"]:visible');
}

test("creates a project and opens the empty React Flow canvas", async ({ page }) => {
    await createProject(page, "Commerce platform");

    await expect(diagramSwitcher(page)).toContainText("Untitled diagram");
    await expect(page.locator(".react-flow")).toBeVisible();
    await expect(page.locator(".react-flow__node")).toHaveCount(0);
    await expect(page.locator(".react-flow__controls")).toHaveCount(0);
    await expect(page.locator(".react-flow__minimap")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "React Flow attribution" })).toHaveCount(0);

    const exportButton = page.getByRole("button", { name: "Export" });
    await expect(exportButton).toBeVisible();
    await exportButton.click();
    await expect(page.getByRole("menu")).toHaveCount(0);
});

test("searches and switches between diagrams", async ({ page }) => {
    await createProject(page, "Architecture workspace");
    await diagramSwitcher(page).click();
    await page.getByRole("menuitem", { name: "New diagram" }).click();
    await expect(diagramSwitcher(page)).toContainText("Diagram 2");
    await diagramSwitcher(page).click();
    await page.locator('input[placeholder="Search diagrams…"]:visible').fill("Untitled");
    await page.getByRole("menuitem", { name: /Untitled diagram/ }).click();
    await expect(diagramSwitcher(page)).toContainText("Untitled diagram");

    await diagramSwitcher(page).click();
    await page.getByRole("menuitem", { name: /Untitled diagram/ }).hover();
    await page.getByRole("button", { name: "Rename Untitled diagram" }).click();
    await page.getByRole("textbox", { name: "Workflow name" }).fill("System context");
    await page.getByRole("button", { name: "Save name" }).click();
    await expect(diagramSwitcher(page)).toContainText("System context");
    await page.waitForTimeout(350);
    await page.reload();
    await expect(diagramSwitcher(page)).toContainText("System context");
});

test("keeps the editor usable on a mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await createProject(page, "Mobile workspace");

    await expect(page.locator(".react-flow")).toBeVisible();
    await expect(page.locator(".react-flow__node")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add component" })).toHaveCount(0);
});
