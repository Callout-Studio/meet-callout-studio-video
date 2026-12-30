/**
 * still.mjs - single frames, quickly.
 *
 *   node scripts/still.mjs <out folder> <scale> S10             the frames S10 names in `stills`
 *   node scripts/still.mjs <out folder> <scale> S10@120 S10@b7.5 S10@wall
 *
 * "@120" is a frame, "@b7.5" is beat 7.5 of the shot, "@wall" one of its named
 * stills. Bundles only the shots it was given and renders four at a time.
 */
import { getCompositions, openBrowser, renderStill } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { bundleOnly } from "./lib.mjs";

const [out, scale, ...wanted] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const started = Date.now();
const inputProps = JSON.parse(process.env.SHEET || "{}");
const { serveUrl } = await bundleOnly([...new Set(wanted.map((w) => w.split("@")[0]))]);
const browser = await openBrowser("chrome", { chromiumOptions: { gl: "angle" } });
const compositions = await getCompositions(serveUrl, { puppeteerInstance: browser, inputProps });
console.log(`bundle ${((Date.now() - started) / 1000).toFixed(1)}s`);
const BEAT = 60 / 86.1328125;
const queue = wanted.flatMap((item) => {
	const [id, at] = item.split("@"), composition = compositions.find((c) => c.id === id), stills = composition?.defaultProps?.stills ?? {};
	const frame = (a) => (a in stills ? stills[a] : a.startsWith("b") ? Math.round(Number(a.slice(1)) * BEAT * 60) : Number(a));
	if (at !== undefined) return [{ id, composition, name: `${id}-${at}`, frame: frame(at) }];
	const all = Object.entries(stills);
	return all.length ? all.map(([n, f]) => ({ id, composition, name: `${id}-${n}`, frame: f })) : [{ id, composition, name: id, frame: 0 }];
});
let failed = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
	while (queue.length) {
		const { id, composition, name, frame } = queue.shift();
		if (!composition || !Number.isFinite(frame)) { console.error(`FAILED ${name}: no such shot or frame`); failed++; continue; }
		const output = path.join(out, `${name}.png`);
		try {
			const problems = [];
			await renderStill({ composition, serveUrl, output, frame: Math.min(composition.durationInFrames - 1, frame), scale: Number(scale), inputProps, puppeteerInstance: browser, timeoutInMilliseconds: 60000, onBrowserLog: (l) => { if (l.type === "error") problems.push(l.text); } });
			console.log(`${output}  frame ${frame}${problems.length ? `  browser errors: ${problems.slice(0, 2).join(" / ").slice(0, 300)}` : ""}`);
		} catch (error) { failed++; console.error(`FAILED ${name}: ${error.message.split("\n").slice(0, 4).join(" ").slice(0, 600)}`); }
	}
}));
await browser.close({ silent: true });
console.log(`done in ${((Date.now() - started) / 1000).toFixed(1)}s`);
process.exit(failed ? 1 : 0);
