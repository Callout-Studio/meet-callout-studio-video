/**
 * css.mjs - Obsidian's own style sheets, fenced so they can live inside the film.
 *
 *   node scripts/obsidian/css.mjs
 *
 * Takes the exact CSS from the film's running Obsidian (app.css, the plugin's
 * styles.css, the editor's and the callouts' generated sheets) and rewrites only
 * what is needed to render the same DOM inside a Remotion frame:
 *   html / body      -> <ob-html> / <ob-body>, so nothing leaks into the film
 *   vh / vw          -> the size of the pictured window, not of the video
 *   :hover, :focus…  -> classes (.ob-hover …) that a shot can switch on
 *   transitions      -> off; the film is a function of the frame number
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { root } from "./launch.mjs";

const need = createRequire(path.join(root, "package.json"));
const postcss = need("postcss"), selectors = need("postcss-selector-parser");

const STATES = { ":hover": "ob-hover", ":focus": "ob-focus", ":focus-visible": "ob-focus-visible", ":focus-within": "ob-focus-within", ":active": "ob-active" };

const rewriteSelector = selectors((list) => {
	list.each((selector) => {
		let anchored = false;
		selector.walk((node) => {
			if (node.type === "tag" && (node.value === "html" || node.value === "body")) { anchored ||= node.parent === selector; node.value = `ob-${node.value}`; }
			if (node.type === "pseudo") {
				if (node.value === ":root") { anchored ||= node.parent === selector; node.replaceWith(selectors.className({ value: "ob-root" })); }
				else if (STATES[node.value]) node.replaceWith(selectors.className({ value: STATES[node.value] }));
			}
		});
		const first = selector.first;
		const starts = first?.type === "tag" && /^ob-(html|body)$/.test(first.value) || first?.type === "class" && first.value === "ob-root";
		if (starts && first.value !== "ob-body") return;
		selector.first.spaces.before = "";
		selector.prepend(selectors.combinator({ value: " " }));
		selector.prepend(selectors.tag({ value: "ob-html" }));
	});
});

export function fence(css, from) {
	const sheet = postcss.parse(css, { from });
	sheet.walkAtRules((rule) => {
		if (rule.name === "font-face" || rule.name === "charset" || rule.name === "import") rule.remove();
		if (rule.name === "media" && /print/.test(rule.params) && !/not print|screen/.test(rule.params)) rule.remove();
	});
	sheet.walkComments((c) => c.remove());
	sheet.walkRules((rule) => {
		for (let up = rule.parent; up; up = up.parent) if (up.type === "atrule" && /keyframes/.test(up.name)) return;
		if (rule.parent.type === "rule") return; // nested rules follow their parent
		try { rule.selector = rewriteSelector.processSync(rule.selector); } catch (error) { console.warn(`left out: ${rule.selector} (${error.message})`); rule.remove(); }
	});
	sheet.walkDecls((decl) => {
		if (/\d(d|s|l)?v[hw]\b/.test(decl.value)) decl.value = decl.value.replace(/(-?[\d.]+)(?:d|s|l)?v([hw])\b/g, (_, n, axis) => `calc(var(--ob-v${axis}) * ${n})`);
	});
	return sheet.toString();
}

export const AFTER = `
ob-html, ob-body { display: block; }
ob-html { position: absolute; left: 0; top: 0; pointer-events: none; -webkit-font-smoothing: antialiased; }
ob-html ob-body { position: relative; width: 100%; height: 100%; margin: 0; overflow: hidden; }
ob-html *, ob-html *::before, ob-html *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }
ob-html ::-webkit-scrollbar { display: none !important; }
/* With a mouse connected macOS keeps room for scroll bars, and every note would move 7 px to the left. */
ob-html, ob-html * { scrollbar-width: none !important; scrollbar-gutter: auto !important; }
/* A part taken out of its window: its ancestors are there for the rules only. */
ob-html [data-shell] { display: contents !important; }
/* The film's caret. It is part of the text; a shot sets its width, colour and whether it is lit. */
ob-html .film-caret { position: relative; font-style: inherit; }
ob-html .film-caret::after { content: ""; position: absolute; top: 0; bottom: 0; left: calc(var(--caret-w, 1.5px) * -0.3); width: var(--caret-w, 1.5px); border-radius: calc(var(--caret-w, 1.5px) / 2); background: var(--caret, currentColor); opacity: var(--caret-on, 1); }
ob-html [data-part] { position: relative !important; inset: auto !important; margin: 0 !important; transform: none !important; }
`;

/**
 * What some callouts look like at this very moment, kept apart as src/obsidian/looks/<name>.css.
 * A scene drawn with className="look-<name>" wears it; everywhere else the usual sheet stays.
 */
export async function look(page, name, ids) {
	const rules = await page.evaluate((ids) => [...document.adoptedStyleSheets].flatMap((s) => [...s.cssRules]).filter((r) => { const t = r.selectorText ?? r.cssText; return !/:not\(/.test(t) && ids.some((id) => t.includes(`[data-callout="${id}"]`)); }).map((r) => r.cssText).join("\n"), ids);
	const css = fence(rules, name).replaceAll(/ob-html (\.theme-dark)?/g, (_, dark) => `ob-html .look-${name}${dark ?? " "}`);
	const out = path.join(root, "src/obsidian/looks");
	mkdirSync(out, { recursive: true });
	writeFileSync(path.join(out, `${name}.css`), `/* Generated by scripts/obsidian/css.mjs. Do not edit. */\n${css}\n`);
	console.log(`looks/${name}.css`.padEnd(22), `${rules.split("\n").length} rules`);
}

/** Every sheet of the running app, in cascade order. */
export const readSheets = (page) => page.evaluate(async () => {
	const text = (sheet) => [...sheet.cssRules].map((r) => r.cssText).join("\n");
	const app = await (await fetch("app://obsidian.md/app.css")).text();
	return {
		before: [...document.styleSheets].slice(0, [...document.styleSheets].findIndex((s) => s.href?.endsWith("app.css"))).map((s) => s.ownerNode.textContent || text(s)),
		app,
		after: [...document.styleSheets].slice([...document.styleSheets].findIndex((s) => s.href?.endsWith("app.css")) + 1).map((s) => s.ownerNode.textContent || text(s)),
		adopted: [...document.adoptedStyleSheets].map(text),
	};
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const { drive } = await import("./app.mjs");
	const { EVENING, STUDIO, SUNSET, definition } = await import("./vault.mjs");
	await drive(async (ob) => {
	const { page } = ob;
	// Everybody who is ever on screen, so the generated sheet knows them all.
	await ob.palettes([SUNSET]); await ob.cast({ add: [definition(STUDIO), EVENING] }); await ob.settle(400);
	const sheets = await readSheets(page);
	const parts = [["editor", ...sheets.before], ["app", sheets.app], ["plugin and snippets", ...sheets.after], ["callouts", ...sheets.adopted]];
	// Pictures the app loads by address become part of the sheet.
	const pictures = [...new Set(parts.flat().join("\n").match(/url\(["']?(?!data:|["']data:|#)[^)"']+["']?\)/g) ?? [])].filter((u) => !/woff|ttf|otf/.test(u));
	const inlined = Object.fromEntries(await Promise.all(pictures.map(async (u) => {
		const address = u.replace(/^url\(["']?|["']?\)$/g, "");
		const data = await page.evaluate(async (a) => {
			const r = await fetch(new URL(a, "app://obsidian.md/app.css")).catch(() => null);
			if (!r?.ok) return null;
			const bytes = new Uint8Array(await r.arrayBuffer());
			return { type: r.headers.get("content-type") || (a.endsWith(".svg") ? "image/svg+xml" : "image/png"), body: btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")) };
		}, address);
		return [u, data ? `url("data:${data.type};base64,${data.body}")` : "none"];
	})));
	console.log("pictures:", Object.entries(inlined).map(([u, v]) => `${u} ${v === "none" ? "MISSING" : "ok"}`).join(", "));
	for (const part of parts) for (let i = 1; i < part.length; i++) for (const [from, to] of Object.entries(inlined)) part[i] = part[i].replaceAll(from, to);
	const css = parts.map(([name, ...list]) => `/* ${name} */\n${list.filter(Boolean).map((s) => fence(s, name)).join("\n")}`).join("\n");
	const out = path.join(root, "src/obsidian");
	mkdirSync(out, { recursive: true });
	writeFileSync(path.join(out, "obsidian.css"), `/* Generated by scripts/obsidian/css.mjs from Obsidian and Callout Studio. Do not edit. */\n${css}\n${AFTER}`);
	console.log(`obsidian.css ${Math.round(css.length / 1024)} KB`, Object.fromEntries(parts.map(([n, ...l]) => [n, l.map((s) => s.length)])));
	await ob.cast(null); await ob.palettes([]);
	});
}
