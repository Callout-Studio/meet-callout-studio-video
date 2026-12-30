#!/usr/bin/env node
/**
 * gallery.mjs - an overview of every light SVG: `index.html` beside them (open
 * it in a browser), and contact sheets as PNG in the folder given as argument.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(process.env.OUT_DIR || path.join(here, "../../../docs/assets/ui-light-SVG"));
const video = path.resolve(process.env.VIDEO_DIR || path.join(here, "../.."));
const sheets = process.argv[2];
const names = readdirSync(dir).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)).sort();
const css = `body{margin:0;background:#f1eff7;font:14px "Inter Variable",Inter,system-ui,sans-serif;color:#1f1b2e;padding:28px}h1{font-size:26px;margin:0 0 18px}
.wall{columns:COLS;column-gap:20px}figure{break-inside:avoid;margin:0 0 20px;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 2px #2a1d5514,0 8px 24px #2a1d5512}
figure svg,figure img{display:block;width:100%;height:auto}figcaption{padding:9px 13px;border-top:1px solid #ece8f6;color:#6b6385;font-size:12px}`;

writeFileSync(path.join(dir, "index.html"), `<!doctype html><meta charset="utf-8"><title>Callout Studio, light</title><style>${css.replace("COLS", "4 360px")}</style><h1>Callout Studio, light: ${names.length} screens</h1><div class="wall">${names.map((n) => `<figure><a href="${n}.svg"><img loading="lazy" src="${n}.svg" alt=""></a><figcaption>${n}</figcaption></figure>`).join("")}</div>\n`);
console.log(`index.html: ${names.length} screens`);

if (sheets) {
	mkdirSync(sheets, { recursive: true });
	const { chromium } = createRequire(path.join(video, "package.json"))("playwright");
	const inter = readFileSync(path.join(video, "node_modules/inter-ui/variable/InterVariable.woff2")).toString("base64");
	const mono = readFileSync(path.join(video, "node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2")).toString("base64");
	const fonts = `@font-face{font-family:"Inter Variable";font-weight:100 900;src:url(data:font/woff2;base64,${inter})}@font-face{font-family:"JetBrains Mono Variable";font-weight:100 800;src:url(data:font/woff2;base64,${mono})}`;
	const browser = await chromium.launch();
	const per = 19;
	await Promise.all(Array.from({ length: Math.ceil(names.length / per) }, async (_, i) => {
		const page = await browser.newPage({ viewport: { width: 2000, height: 1200 } });
		const body = names.slice(i * per, i * per + per).map((n) => {
			// Each picture numbers its clips and gradients from 1, so they get a prefix of their own on a shared page.
			const svg = readFileSync(path.join(dir, `${n}.svg`), "utf8").replace(/id="((?:clip|gradient|blur)-[\d_]+)"/g, `id="${n}-$1"`).replace(/url\(#/g, `url(#${n}-`);
			return `<figure>${svg}<figcaption>${n}</figcaption></figure>`;
		}).join("");
		await page.setContent(`<style>${fonts}${css.replace("COLS", "5")}</style><div class="wall">${body}</div>`);
		await page.evaluate(() => document.fonts.ready);
		await page.screenshot({ path: path.join(sheets, `sheet-${i + 1}.png`), fullPage: true });
		await page.close();
	}));
	await browser.close();
	console.log(`contact sheets → ${sheets}`);
}
