// Usage: node scripts/reels.mjs <site url> <out folder> [id...] [--at=1.5,4]
// Saves <id>.mp4 (without sound), <id>-sounds.json, or single stills when --at is given.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const [url, out, ...rest] = process.argv.slice(2);
const stills = rest.find((a) => a.startsWith("--at="))?.slice(5).split(",").map(Number);
const ids = rest.filter((a) => !a.startsWith("--"));
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();

async function make(id) {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
  page.on("pageerror", (e) => console.error(id, e.message));
  await page.goto(`${url}/reel.html?v=${id}`);
  await page.waitForFunction(() => window.reelFrame);
  await page.evaluate(() => document.fonts.ready);
  const { frames, fps } = await page.evaluate(() => ({ frames: window.reelInfo.frames, fps: window.reelInfo.fps }));
  const wanted = stills?.map((s) => Math.round(s * fps));
  const video = wanted ? null : spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-r", String(fps), "-c:v", "mjpeg", "-i", "-",
    "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", `${out}/${id}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
  for (let n = 0; n < frames; n++) {
    await page.evaluate((i) => window.reelFrame(i), n);
    if (wanted) {
      if (wanted.includes(n)) await page.screenshot({ path: `${out}/${id}-${n}.png` });
    } else {
      const shot = await page.screenshot({ type: "jpeg", quality: 95 });
      if (!video.stdin.write(shot)) await new Promise((r) => video.stdin.once("drain", r));
    }
  }
  if (video) {
    writeFileSync(`${out}/${id}-sounds.json`, JSON.stringify({ length: frames / fps, sounds: await page.evaluate(() => window.reelInfo.sounds) }));
    video.stdin.end();
    await new Promise((r) => video.on("close", r));
  }
  await page.close();
  console.log(id, "done");
}

const queue = [...ids];
await Promise.all([1, 2, 3].map(async () => { while (queue.length) await make(queue.shift()); }));
await browser.close();
