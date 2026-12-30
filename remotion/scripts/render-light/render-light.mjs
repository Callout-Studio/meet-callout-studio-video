#!/usr/bin/env node
/**
 * render-light.mjs - draw Callout Studio's real UI, from the plugin's source,
 * as light-theme SVGs whose every element is a group of its own.
 *
 *   node render-light.mjs                 every scene
 *   node render-light.mjs create-editor   only these
 *
 * How: the plugin already draws its guide's pictures by mounting its real
 * windows in an offline page and walking the DOM into vectors. This script runs
 * that same machinery with a few changes (patches.mjs), without touching the
 * plugin's folder: the light theme, Inter, and one <g> per DOM element with its
 * classes and its box, so the film can move each of them.
 *
 * Out: <out>/<scene>.svg, and, when TREES_DIR is set, <trees>/<scene>.json
 * (the same picture as a tree a program can animate).
 *
 * Settings (environment): PLUGIN_DIR, VIDEO_DIR (the Remotion project, for its
 * fonts and Playwright), OUT_DIR, TREES_DIR.
 */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { patch, PATCHES } from "./patches.mjs";
import { pageCss, settingsSpacing, widthCss } from "./page-css.mjs";
import { SIZES } from "./sizes.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
if (!process.env.PLUGIN_DIR) throw new Error("Set PLUGIN_DIR to the folder of the plugin (see remotion/README.md)");
const plugin = path.resolve(process.env.PLUGIN_DIR);
const video = path.resolve(process.env.VIDEO_DIR || path.join(here, "../.."));
const out = path.resolve(process.env.OUT_DIR || path.join(here, "../../../docs/assets/ui-light-SVG"));
const trees = process.env.TREES_DIR && path.resolve(process.env.TREES_DIR);
const guide = path.join(plugin, "scripts/user-guide");

const fromPlugin = createRequire(path.join(plugin, "package.json"));
const { chromium } = createRequire(path.join(video, "package.json"))("playwright");
const { build } = fromPlugin("esbuild");
const load = (file) => import(pathToFileURL(file).href);

// The Node-side files that need patching are used from a scratch copy.
const scratch = path.join(tmpdir(), `callout-light-${process.pid}`);
mkdirSync(scratch, { recursive: true });
const patched = async (name) => {
	const file = path.join(scratch, name);
	writeFileSync(file, patch(name, readFileSync(path.join(guide, name), "utf8")));
	return load(file);
};
const { exportSvg } = await patched("vector-exporter.mjs");
const { verifyScene, verifySvg } = await patched("verify-scene.mjs");
rmSync(scratch, { recursive: true, force: true });

const { loadObsidianAssets } = await load(path.join(guide, "obsidian-assets.mjs"));
const { guideRuntimeOptions } = await load(path.join(guide, "guideRuntime.mjs"));
const { settingsPageCss } = await load(path.join(guide, "settingsPageLayout.mjs"));
const { appCss, icons, glyphs, version } = loadObsidianAssets();
const pluginCss = readFileSync(path.join(plugin, "styles.css"), "utf8");

const font = (family, file, weight = "100 900") => `@font-face { font-family:"${family}"; font-weight:${weight}; font-style:normal; src:url(data:font/woff2;base64,${readFileSync(path.join(video, "node_modules", file)).toString("base64")}) format("woff2"); }`;
const fontCss = [
	font("Inter Variable", "inter-ui/variable/InterVariable.woff2"),
	font("JetBrains Mono Variable", "@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2", "100 800"),
].join("\n");

const options = guideRuntimeOptions(plugin);
const { outputFiles } = await build({
	entryPoints: [path.join(guide, "scenes.mjs")],
	bundle: true, write: false, format: "iife", globalName: "userGuideScenes",
	nodePaths: [path.join(plugin, "node_modules")],
	...options,
	plugins: [
		{
			name: "film",
			setup(api) {
				api.onResolve({ filter: /^film:scenes$/ }, () => ({ path: path.join(here, "film-scenes.mjs") }));
				api.onResolve({ filter: /^film:(guide|src|root)\// }, ({ path: id }) => {
					const [, where, rest] = /^film:(guide|src|root)\/(.*)$/.exec(id);
					return { path: path.join({ guide, src: path.join(plugin, "src"), root: plugin }[where], rest) };
				});
				api.onLoad({ filter: /scripts\/user-guide\/scenes\.mjs$/ }, ({ path: file }) => ({
					contents: patch("scenes.mjs", readFileSync(file, "utf8")), loader: "js", resolveDir: path.dirname(file),
				}));
			},
		},
		...options.plugins,
	],
});
const bundle = outputFiles[0].text;

const browser = await chromium.launch({ headless: true });
mkdirSync(out, { recursive: true });
if (trees) mkdirSync(trees, { recursive: true });
const failures = [];

/** The picture as a tree of plain objects, which the Remotion project imports. */
const toTree = (svg) => {
	const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
	const walk = (el) => {
		const node = { t: el.localName }, attrs = {};
		for (const { name, value } of el.attributes) {
			if (name === "class") { if (value) node.c = value; }
			else if (name === "data-box") node.b = value.split(" ").map(Number);
			else if (name === "data-tag") node.e = value;
			else if (name === "data-label") node.l = value;
			else if (name === "data-type") node.y = value;
			else if (name !== "xmlns" && name !== "xml:space" && name !== "unicode-bidi") attrs[name] = value;
		}
		if (Object.keys(attrs).length) node.a = attrs;
		if (el.localName === "text") { node.s = el.textContent; return node; }
		const kids = [...el.children].filter((child) => !["title", "desc"].includes(child.localName)).map(walk);
		if (kids.length) node.k = kids;
		return node;
	};
	const root = doc.documentElement;
	return { w: Number(root.getAttribute("width")), h: Number(root.getAttribute("height")), k: walk(root).k };
};

/** Mount one scene in its own page, check it, and write it. */
async function draw(name) {
	const size = SIZES[name] ?? {};
	const page = await browser.newPage({ viewport: { width: 1600, height: 1400 }, colorScheme: "light" });
	try {
		const requests = [], errors = [];
		await page.route("**/*", (route) => { requests.push(route.request().url()); return route.abort(); });
		page.on("pageerror", (error) => errors.push(error.message));
		await page.setContent('<!doctype html><html><head></head><body class="theme-light is-desktop"></body></html>');
		for (const content of [fontCss, appCss, pluginCss, pageCss, settingsPageCss({ width: size.width ?? 640 }), settingsSpacing, widthCss(size.width === null ? 0 : size.width ?? 640), size.css].filter(Boolean)) await page.addStyleTag({ content });
		await page.evaluate(({ icons, glyphs, version }) => {
			globalThis.__CS_GUIDE_ICONS__ = icons;
			globalThis.__CS_GUIDE_GLYPHS__ = glyphs;
			globalThis.__CS_GUIDE_OBSIDIAN_VERSION__ = version;
		}, { icons, glyphs, version });
		// Both faces in every weight the UI uses, before anything is measured.
		await page.evaluate(() => Promise.all([400, 500, 600, 700, 800].flatMap((w) => [document.fonts.load(`${w} 16px "Inter Variable"`), document.fonts.load(`${w} 16px "JetBrains Mono Variable"`)])));
		await page.addScriptTag({ content: bundle });
		const metadata = await page.evaluate((scene) => userGuideScenes.mountScene(scene), name);
		if (!size.unchecked) await verifyScene(page, name, metadata.selector);
		let svg = await exportSvg(page, metadata.selector, { ...metadata, description: (metadata.description ?? "").replace(/dark[- ]mode/gi, "light mode").replace(/default dark theme/g, "default light theme"), padding: 0, frame: { stroke: "none", radius: 0 } });
		// One font stack for every text: Inter, or JetBrains Mono where Obsidian asks for its monospace.
		svg = svg.replace(/font-family="([^"]*)"/g, (_, stack) => (/JetBrains/.test(stack) && !/^[^,]*,?\s*(?:&quot;)?Inter Variable/.test(stack) ? "font-family=\"'JetBrains Mono Variable', 'JetBrains Mono', monospace\"" : "font-family=\"'Inter Variable', Inter, system-ui, sans-serif\""));
		assert.ok(!/<(?:foreignObject|script|image)\b/i.test(svg), "SVG must be standalone vector artwork");
		await verifySvg(page, svg, name);
		assert.deepEqual(errors, [], "browser errors");
		assert.deepEqual(requests, [], "attempted network access");
		const tree = await page.evaluate(toTree, svg);
		writeFileSync(path.join(out, `${name}.svg`), svg);
		if (trees) writeFileSync(path.join(trees, `${name}.json`), JSON.stringify(tree));
		console.log(`${name.padEnd(28)} ${tree.w}×${tree.h}  ${Math.round(svg.length / 1024)} KiB`);
	} catch (error) {
		failures.push(name);
		console.error(`FAILED ${name}: ${error.message.split("\n")[0]}`);
	}
	await page.close();
}

const index = await browser.newPage();
await index.addScriptTag({ content: bundle });
const available = await index.evaluate(() => userGuideScenes.sceneNames);
await index.close();
const asked = process.argv.slice(2);
for (const name of asked) assert.ok(available.includes(name), `Unknown scene: ${name}`);
// The scenes about another theme need its CSS and say nothing about ours.
const queue = asked.length ? asked : available.filter((name) => !name.startsWith("theme-"));
const total = queue.length;
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await draw(queue.shift()); }));
await browser.close();
console.log(`\n${total - failures.length}/${total} scenes → ${out}`);
if (failures.length) { console.error(`Failed: ${failures.join(", ")}`); process.exit(1); }
