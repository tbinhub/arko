import { expect, test, type Page } from "@playwright/test";

const tour = (page: Page) => page.getByRole("region", { name: "Arko tour" });

async function getStarted(page: Page) {
    await page.goto("/");
    await page.getByRole("button", { name: "Get Started" }).click();
    await expect(page).toHaveURL(/\/projects\/[^/]+\/diagrams\/[^/]+/);
    await expect(page.getByRole("dialog", { name: "Welcome to Arko" })).toBeVisible();
}

test.describe("on a wide screen", () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    test("welcomes a new user once and remembers a skip", async ({ page }) => {
        await getStarted(page);
        await expect(page.locator(".react-flow__node-component")).toHaveCount(4);
        await page.getByRole("button", { name: "Skip" }).click();
        await expect(page.getByRole("dialog")).toHaveCount(0);

        await page.reload();
        await expect(page.locator(".react-flow__node-component")).toHaveCount(4);
        await expect(page.getByRole("dialog")).toHaveCount(0);

        await page.goto("/");
        await page.getByRole("button", { name: "Get Started" }).click();
        await expect(page).toHaveURL("/projects");
        await expect(page.getByText("Getting started").first()).toBeVisible();
    });

    test("moves the bar with the clip and opens a step on demand", async ({ page }) => {
        await getStarted(page);
        const dialog = page.getByRole("dialog");
        const video = dialog.locator('video[aria-hidden="false"]');
        const bar = dialog.locator('[data-onboarding="progress"]').first();
        const readGap = () =>
            Promise.all([
                video.evaluate((item: HTMLVideoElement) => item.currentTime / (item.duration || 4)),
                bar.evaluate((item) => new DOMMatrix(getComputedStyle(item).transform).a),
            ]);

        await expect
            .poll(() => video.evaluate((item: HTMLVideoElement) => item.currentTime))
            .toBeGreaterThan(0.4);
        await dialog.getByRole("button", { name: "Pause video" }).click();
        await expect(dialog.getByRole("button", { name: "Play video" })).toBeVisible();
        await expect
            .poll(async () => {
                const [time, shown] = await readGap();
                return shown > 0.05 && Math.abs(time - shown) < 0.01;
            })
            .toBe(true);

        await dialog.getByRole("button", { name: "Play video" }).click();
        await expect(dialog.getByRole("tab", { name: "Connect" })).toHaveAttribute(
            "aria-selected",
            "true",
            { timeout: 10_000 },
        );
        await dialog.getByRole("tab", { name: "Customize" }).click();
        await expect(dialog.getByRole("heading", { name: "Make it yours" })).toBeVisible();
        await expect(video).toHaveAttribute("src", /customize-light/);
    });

    test("follows real actions through the whole tour", async ({ page }) => {
        await getStarted(page);
        await page.getByRole("button", { name: "Start tour" }).click();

        await expect(tour(page)).toContainText("1 of 3");
        await page.getByRole("button", { name: "Add MySQL", exact: true }).click();

        await expect(tour(page)).toContainText("2 of 3");
        const repository = page.locator('.react-flow__node[data-id="starter-repository"]');
        const mysql = page.locator(".react-flow__node-component").filter({ hasText: "MySQL" });
        await page.waitForTimeout(700);
        await repository.hover();
        // Any point of the side works and the arrow still ends up straight
        await repository
            .locator('[data-handleid="right-start"]')
            .dragTo(mysql.locator('[data-handleid="left-end"]'));

        await expect(tour(page)).toContainText("3 of 3");
        const line = page.locator(".react-flow__edge").nth(3).locator(".react-flow__edge-path");
        await expect
            .poll(() => line.evaluate((item: SVGPathElement) => item.getBBox().height))
            .toBeLessThan(1);
        await page.getByRole("button", { name: "green color preset" }).click();

        await expect(tour(page)).toContainText("Your first diagram is ready");
        // Every arrow of the finished diagram is a moving dashed line
        await expect(page.locator(".react-flow__edge .arko-edge-flow")).toHaveCount(4);
        await expect(page.locator(".react-flow__edge animateMotion")).toHaveCount(0);

        await tour(page).getByRole("button", { name: "New project" }).click();
        await expect(page.getByText("Start your diagram")).toBeVisible();
        await expect(tour(page)).toHaveCount(0);
    });

    test("closes with Escape and repeats on a fresh diagram", async ({ page }) => {
        await getStarted(page);
        await page.getByRole("button", { name: "Start tour" }).click();
        await tour(page).getByRole("button", { name: "Watch" }).click();
        await expect(page.getByRole("dialog", { name: "Add a node" })).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect(tour(page)).toBeVisible();
        await tour(page).getByRole("button", { name: "Make it for me" }).click();
        await expect(tour(page)).toContainText("2 of 3");
        await page.keyboard.press("Escape");
        await expect(tour(page)).toHaveCount(0);

        const firstUrl = page.url();
        await page.getByRole("button", { name: "Take the tour" }).click();
        await page.getByRole("button", { name: "Start tour" }).click();
        await expect(tour(page)).toContainText("1 of 3");
        expect(page.url()).not.toBe(firstUrl);
        // The first diagram stays hidden in the page and the tour has to use the new one
        const editor = page.getByRole("application");
        await expect(editor.locator(".react-flow__node-component")).toHaveCount(4);
        await expect(page.locator('[data-onboarding="spotlight"]')).toBeVisible();
        await tour(page).getByRole("button", { name: "Make it for me" }).click();
        await expect(tour(page)).toContainText("2 of 3");
        await expect(editor.locator(".react-flow__node-component")).toHaveCount(5);
    });
});

for (const [place, index] of [
    ["hero", 0],
    ["card", 1],
] as const) {
    test(`guides a new user from the Create canvas button in the ${place}`, async ({ page }) => {
        const openCanvas = async () => {
            await page.goto("/");
            await page.getByRole("button", { name: "Create canvas" }).nth(index).click();
        };
        await openCanvas();
        const welcome = page.getByRole("dialog", { name: "Welcome to Arko" });
        await expect(welcome).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(welcome).toHaveCount(0);

        await openCanvas();
        await expect(page).toHaveURL("/projects");
    });
}

test("offers clips and templates without a tour on a small screen", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await getStarted(page);
    await expect(page.getByRole("button", { name: "Start tour" })).toHaveCount(0);
    await page.getByRole("link", { name: "Use template" }).click();
    await expect(page).toHaveURL("/#templates");
});
