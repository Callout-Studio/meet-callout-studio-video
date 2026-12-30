/**
 * render.mjs - the film, one file per shot.
 *
 *   node scripts/render.mjs <out folder> S01 S02 …      these shots (all of them when none is named)
 *   node scripts/render.mjs <out folder> Full           everything in a row, in one file
 *   SCALE=0.5 CRF=22 TABS=4 node scripts/render.mjs …   a quick look
 *
 * Every file is called by its number and its title in docs/shots/final-version.json: "07 Your own colours.mp4". The whole film is "Full.mp4".
 * H.264, 1920 x 1080, 60 fps, high quality, ready for an editing program. ALPHA=1 gives ProRes 4444.
 */
import { ensureBrowser, getCompositions, renderMedia } from "@remotion/renderer";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { bundleOnly, root } from "./lib.mjs";

const [out, ...named] = process.argv.slice(2);
if (!out) { console.error("Where to? node scripts/render.mjs <out folder> [S01 …]"); process.exit(1); }
mkdirSync(out, { recursive: true });
const ids = named.length ? named : readdirSync(path.join(root, "src/shots")).filter((f) => /^S\d\d\.tsx$/.test(f)).map((f) => f.slice(0, -4)).sort();
const titles = Object.fromEntries(JSON.parse(readFileSync(path.join(root, "../docs/shots/final-version.json"), "utf8")).map((s) => [s.shot, s.title]));
/** S07 → "07 Your own colours". Only letters, digits, spaces and hyphens, so that every system and editing program takes it. */
const fileName = (id) => titles[id] ? `${id.slice(1)} ${titles[id].replace(/[^\w\s-]/g, "").replace(/\s+/g, " ").trim()}` : id;
const { SCALE = "1", CRF = "15", TABS = "6", ALPHA } = process.env;
await ensureBrowser();
const { serveUrl } = await bundleOnly(ids);
const compositions = await getCompositions(serveUrl);
for (const id of ids) {
	const composition = compositions.find((c) => c.id === id), started = Date.now();
	if (!composition) { console.error(`FAILED ${id}: no such shot`); process.exitCode = 1; continue; }
	const outputLocation = path.join(out, `${fileName(id)}.${ALPHA ? "mov" : "mp4"}`);
	try {
		await renderMedia({
			composition, serveUrl, outputLocation, scale: Number(SCALE), concurrency: Number(TABS), overwrite: true, muted: true,
			chromiumOptions: { gl: "angle" }, timeoutInMilliseconds: 60000, logLevel: "error",
			...(ALPHA ? { codec: "prores", proResProfile: "4444", pixelFormat: "yuva444p10le", imageFormat: "png" } : { codec: "h264", crf: Number(CRF), pixelFormat: "yuv420p", colorSpace: "bt709", imageFormat: "jpeg", jpegQuality: 98, x264Preset: "medium" }),
		});
		const s = (Date.now() - started) / 1000;
		console.log(`${outputLocation}  ${composition.durationInFrames} frames in ${s.toFixed(0)}s (${(composition.durationInFrames / s).toFixed(1)} a second)`);
	} catch (error) { process.exitCode = 1; console.error(`FAILED ${id}: ${error.message.split("\n").slice(0, 3).join(" ").slice(0, 500)}`); }
}
