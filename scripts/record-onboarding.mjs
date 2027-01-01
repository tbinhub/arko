// Records the onboarding clips from the running app
// Start the app first and then run npm run onboarding:record
// One take per theme is cut into the clips so each clip starts where the last one stopped
import { spawn } from "node:child_process";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
const output = path.resolve("public/onboarding");
const fps = 60;
const size = { width: 1280, height: 720 };
const screen = { width: 1600, height: 900 };

async function findFfmpeg() {
    if (process.env.FFMPEG) return process.env.FFMPEG;
    let folder = path.dirname(chromium.executablePath());
    while (!path.basename(folder).startsWith("ms-playwright")) {
        const parent = path.dirname(folder);
        if (parent === folder) throw new Error("Set FFMPEG to the path of ffmpeg");
        folder = parent;
    }
    const name = (await readdir(folder)).find((entry) => entry.startsWith("ffmpeg-"));
    if (!name) throw new Error("Run npx playwright install ffmpeg");
    const files = await readdir(path.join(folder, name));
    return path.join(
        folder,
        name,
        files.find((file) => file.startsWith("ffmpeg")),
    );
}

function ease(t) {
    return t ** 3 * (t * (t * 6 - 15) + 10);
}

// A picture of this width around a point that never leaves the page
function viewAt(x, y, width) {
    const height = (width * size.height) / size.width;
    return {
        x: Math.max(0, Math.min(x - width / 2, screen.width - width)),
        y: Math.max(0, Math.min(y - height / 2, screen.height - height)),
        width,
    };
}

function createRecorder(page, session) {
    const frames = [];
    const mouse = { x: 900, y: 660 };
    const view = viewAt(800, 450, screen.width);
    const glides = new Set();
    let count = 0;

    // Page time only moves with the frames so nothing depends on the speed of the capture
    async function frame() {
        count += 1;
        const now = Math.round((count * 1000) / fps);
        await page.clock.runFor(now - Math.round(((count - 1) * 1000) / fps));
        for (const glide of glides) if (glide()) glides.delete(glide);
        await page.mouse.move(mouse.x, mouse.y);
        await page.evaluate(
            ({ x, y, now }) => {
                document.getElementById("recording-cursor").style.translate = `${x}px ${y}px`;
                for (const drawing of document.querySelectorAll("svg:has(animateMotion)")) {
                    if (drawing.ownerSVGElement) continue;
                    drawing.pauseAnimations();
                    drawing.setCurrentTime(now / 1000);
                }
                const started = (window.recordingStarted ??= new WeakMap());
                for (const animation of document.getAnimations()) {
                    if (!started.has(animation)) started.set(animation, now);
                    const end = animation.effect.getComputedTiming().endTime;
                    const passed = now - started.get(animation);
                    if (passed >= end) animation.finish();
                    else {
                        animation.pause();
                        animation.currentTime = passed;
                    }
                }
            },
            { ...mouse, now },
        );
        const { data } = await session.send("Page.captureScreenshot", {
            format: "jpeg",
            quality: 95,
            clip: {
                x: view.x,
                y: view.y,
                width: view.width,
                height: (view.width * size.height) / size.width,
                scale: size.width / view.width,
            },
        });
        frames.push(Buffer.from(data, "base64"));
    }

    async function hold(seconds) {
        for (let index = 0; index < Math.round(seconds * fps); index += 1) await frame();
    }

    // A glide runs beside whatever happens next
    function glide(target, goal, seconds) {
        const from = { ...target };
        const total = Math.round(seconds * fps);
        let index = 0;
        glides.add(() => {
            index += 1;
            const amount = ease(index / total);
            for (const key of Object.keys(goal)) {
                target[key] = from[key] + (goal[key] - from[key]) * amount;
            }
            return index >= total;
        });
    }

    function look(x, y, width, seconds) {
        glide(view, viewAt(x, y, width), seconds);
    }

    async function moveTo(x, y, seconds) {
        glide(mouse, { x, y }, seconds);
        await hold(seconds);
    }

    async function press(isDown) {
        await page.evaluate((down) => {
            document.getElementById("recording-cursor").dataset.down = String(down);
        }, isDown);
        if (isDown) await page.mouse.down();
        else await page.mouse.up();
        await hold(0.1);
    }

    async function click(locator, seconds) {
        const box = await locator.boundingBox();
        await moveTo(box.x + box.width / 2, box.y + box.height / 2, seconds);
        await hold(0.08);
        await press(true);
        await press(false);
    }

    return { page, frames, hold, look, moveTo, press, click };
}

async function middleOf(locator) {
    const box = await locator.boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
}

async function recordAdd({ page, hold, look, click, moveTo }) {
    const item = page.getByRole("button", { name: "Add MySQL", exact: true });
    const { y } = await middleOf(item);
    await hold(0.35);
    look(560, (y + 478) / 2, 1120, 1.2);
    await click(item, 1.3);
    await hold(0.3);
    look(800, 478, 860, 1.3);
    await moveTo(760, 620, 1.3);
    await hold(0.5);
}

async function recordConnect({ page, hold, look, moveTo, press }) {
    const nodes = page.locator(".react-flow__node-component");
    const start = await middleOf(nodes.nth(3).locator('[data-handleid="right"]'));
    const end = await middleOf(nodes.nth(4).locator('[data-handleid="left"]'));
    look(start.x - 15, start.y, 620, 1.1);
    await moveTo(start.x, start.y, 1.1);
    await hold(0.2);
    await press(true);
    await moveTo(end.x, end.y, 0.9);
    await press(false);
    await moveTo(end.x - 60, end.y + 110, 0.7);
    await hold(0.4);
    look(1150, 312, 900, 1.2);
    await hold(1.3);
}

async function recordCustomize({ page, hold, look, click, press, moveTo }) {
    // From here on the clip shows more than the tour asks for
    await page.evaluate(() => {
        const buttons = document.querySelectorAll('[aria-label="Arko tour"] button');
        [...buttons].find((button) => button.textContent === "Skip").click();
    });
    const title = page.locator("#component-title");
    await click(title, 0.8);
    await title.selectText();
    await hold(0.25);
    for (const letter of "Orders DB") {
        await page.keyboard.type(letter);
        await hold(0.06);
    }
    await page.keyboard.press("Enter");
    await hold(0.3);

    const preset = page.getByRole("button", { name: "green color preset" });
    const distance = Math.max(0, (await middleOf(preset)).y - 400);
    const total = Math.round(0.7 * fps);
    if (distance > 0) {
        await moveTo(1400, 420, 0.4);
        for (let index = 1; index <= total; index += 1) {
            await preset.evaluate(
                (item, top) => {
                    let panel = item.parentElement;
                    while (panel && !/auto|scroll/.test(getComputedStyle(panel).overflowY)) {
                        panel = panel.parentElement;
                    }
                    panel.scrollTop = top;
                },
                distance * ease(index / total),
            );
            await hold(1 / fps);
        }
    }
    await click(preset, 0.7);
    await hold(0.5);

    const edge = page.locator(".react-flow__edge").nth(3).locator(".react-flow__edge-path");
    const { box: line, x, y } = await middleOf(edge);
    look(x - 60, y - 20, 620, 1.1);
    await moveTo(line.x + line.width * 0.4, y, 1.1);
    await press(true);
    await press(false);
    await hold(0.2);
    await click(page.getByRole("button", { name: "Animate line" }), 0.7);
    await hold(0.5);
    await moveTo(x - 120, y + 120, 0.7);
    await press(true);
    await press(false);
    look(800, 478, 860, 1.4);
    await hold(3);
}

const scenes = {
    add: recordAdd,
    connect: recordConnect,
    customize: recordCustomize,
};

async function encode(ffmpeg, frames, file) {
    const process = spawn(ffmpeg, [
        ...["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg"],
        ...["-framerate", String(fps), "-i", "pipe:0"],
        ...["-vf", `scale=${size.width}:${size.height}:flags=lanczos`, "-pix_fmt", "yuv420p"],
        ...["-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "30", "-row-mt", "1", "-g", "250"],
        ...["-an", file],
    ]);
    process.stderr.on("data", (data) => console.error(String(data)));
    const finished = new Promise((resolve, reject) => {
        process.on("error", reject);
        process.on("close", (code) =>
            code === 0 ? resolve() : reject(new Error(`ffmpeg stopped with ${code}`)),
        );
    });
    for (const frame of frames) {
        if (!process.stdin.write(frame)) {
            await new Promise((resolve) => process.stdin.once("drain", resolve));
        }
    }
    process.stdin.end();
    await finished;
}

async function recordTheme(browser, ffmpeg, theme) {
    const context = await browser.newContext({ baseURL, viewport: screen, colorScheme: theme });
    await context.addInitScript((value) => window.localStorage.setItem("theme", value), theme);
    const page = await context.newPage();
    await page.clock.install();
    await page.goto("/");
    await page.getByRole("button", { name: "Get Started" }).click();
    await page.getByRole("button", { name: "Start tour" }).click();
    await page.getByRole("region", { name: "Arko tour" }).getByText("1 of 3").waitFor();

    // The tour runs unseen and moves the diagram from step to step
    await page.addStyleTag({
        content: `
            [aria-label="Arko tour"], [data-onboarding="spotlight"], [data-onboarding="hint"] { visibility: hidden !important; }
            #recording-cursor { position: fixed; inset: 0 auto auto 0; z-index: 9999; pointer-events: none; }
            #recording-cursor img { display: block; width: 28px; margin: -4px; transition: scale 120ms ease-out; transform-origin: 4px 4px; }
            #recording-cursor[data-down="true"] img { scale: 0.88; }
            #recording-cursor::before { content: ""; position: absolute; left: -18px; top: -18px; width: 36px; height: 36px; border-radius: 99px; background: var(--primary); opacity: 0; scale: 0.4; transition: opacity 220ms ease-out, scale 220ms ease-out; }
            #recording-cursor[data-down="true"]::before { opacity: 0.35; scale: 1; }
        `,
    });
    await page.evaluate(() => {
        const cursor = document.createElement("div");
        cursor.id = "recording-cursor";
        const image = document.createElement("img");
        image.src = "/arko-cursor.svg";
        cursor.append(image);
        document.body.append(cursor);
    });
    await page.waitForTimeout(1500);
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 200);

    const recorder = createRecorder(page, await context.newCDPSession(page));
    await recorder.hold(0.2);
    for (const [id, record] of Object.entries(scenes)) {
        recorder.frames.length = 0;
        await record(recorder);
        const file = path.join(output, `${id}-${theme}`);
        await writeFile(`${file}.jpg`, recorder.frames.at(-1));
        await encode(ffmpeg, recorder.frames, `${file}.webm`);
        console.log(`${id}-${theme} ${(recorder.frames.length / fps).toFixed(1)}s`);
    }
    await context.close();
}

await mkdir(output, { recursive: true });
const ffmpeg = await findFfmpeg();
const browser = await chromium.launch();
try {
    await Promise.all(["light", "dark"].map((theme) => recordTheme(browser, ffmpeg, theme)));
} finally {
    await browser.close();
}
