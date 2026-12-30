/**
 * patches.mjs - what "light, and taken apart" changes in the plugin's own
 * guide renderer. Nothing is ever written into the plugin's folder: each file
 * is read, changed in memory, and used from there.
 *
 * Every patch must match exactly once. If the plugin changes and one of them
 * stops matching, the renderer stops and names it, instead of quietly drawing
 * a dark or a half-taken-apart picture.
 */
export const PATCHES = {
	/** Mount every scene on Obsidian's light theme, and add the film's own scenes. */
	"scenes.mjs": [
		['document.body.className = "theme-dark is-desktop";', 'document.body.className = "theme-light is-desktop";'],
		["const mounts = {", "const mounts = { ...filmScenes,"],
		['import "./mascotStill.mjs";', 'import "./mascotStill.mjs";\nimport { scenes as filmScenes } from "film:scenes";'],
	],

	/** The guide's own checks, asked of a light picture. */
	"verify-scene.mjs": [
		['document.body.classList.contains("theme-dark") && matchMedia("(prefers-color-scheme: dark)").matches, "expected dark mode"', 'document.body.classList.contains("theme-light") && matchMedia("(prefers-color-scheme: light)").matches, "expected light mode"'],
		['every(channel => channel < 80), "expected a dark scene surface"', 'every(channel => channel > 230), "expected a light scene surface"'],
		// A see-through scene shows the page behind it. (In the dark, `rgba(0, 0, 0, 0)` passed for a dark surface.)
		["const color = getComputedStyle(root).backgroundColor.match(/[\\d.]+/g)?.map(Number);", 'const surface = [root, document.body].map(el => getComputedStyle(el).backgroundColor).find(value => !/, 0\\)$/.test(value)); const color = surface?.match(/[\\d.]+/g)?.map(Number);'],
		// Pictures for the film are not held to the guide's page height.
		['require(root.getBoundingClientRect().height <= 704.5, "window exceeds documentation height limit");', ""],
		['"linearGradient", "stop"]);', '"linearGradient", "stop", "filter", "feGaussianBlur"]);'],
		['if (Number(doc.documentElement.getAttribute("height")) > 760) throw new Error(`${name}: vector exceeds maximum image height`);', ""],
	],

	/**
	 * Keep every DOM element as a group of its own, with its classes and its box
	 * on it. The guide's exporter flattens the page into one long list of shapes;
	 * for animation each row, button, toggle and word has to be addressable.
	 */
	"vector-exporter.mjs": [
		["		function walk(element) {", `		function identify(element, r) {
			const cls = (typeof element.className === "string" ? element.className : element.getAttribute("class")) || "";
			const label = element.getAttribute("aria-label") || "", kind = element.getAttribute("type") || "";
			return \`class="\${escape(cls.trim())}" data-tag="\${element.tagName.toLowerCase()}" data-box="\${n(r.x)} \${n(r.y)} \${n(r.width)} \${n(r.height)}"\${label ? \` data-label="\${escape(label)}"\` : ""}\${kind ? \` data-type="\${escape(kind)}"\` : ""}\`;
		}
		function walk(element) {`],
		["if (element instanceof SVGSVGElement) return artwork(element, r);", "if (element instanceof SVGSVGElement) return `<g ${identify(element, r)}>${artwork(element, r)}</g>`;"],
		["			return Number(style.opacity) < 1 ? `<g opacity=\"${style.opacity}\">${result}</g>` : result;", "			return result ? `<g ${identify(element, r)}${Number(style.opacity) < 1 ? ` opacity=\"${style.opacity}\"` : \"\"}>${result}</g>` : \"\";"],
		// Light Obsidian draws its buttons, lists and switches with an inset hairline and a
		// soft shadow; the guide's dark pictures could leave both out, these cannot: a white
		// button on a white card would lose its edge. A shadow is a blurred copy of the box
		// laid under it (only under a box that has a fill to hide its middle).
		["			const background = backgrounds(style);\n			if (background.at(-1).clip", `			const hairlines = [], opaqueBox = visibleColor(style.backgroundColor);
			for (const shadow of layers(style.boxShadow)) {
				const parts = /^(.+?)\\s+(-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px( inset)?$/.exec(shadow);
				if (!parts || !visibleColor(color(parts[1]))) continue;
				const [dx, dy, blur, spread] = parts.slice(2, 6).map(Number);
				if (parts[6]) {
					if (!dx && !dy && !blur && spread > 0) hairlines.push(rect({ x: r.x + spread / 2, y: r.y + spread / 2, width: r.width - spread, height: r.height - spread }, "none", radius.map(v => Math.max(0, v - spread / 2)), \`stroke="\${escape(color(parts[1]))}" stroke-width="\${n(spread)}"\`));
				} else if (blur > 0 && opaqueBox) {
					const id = \`blur-\${String(blur).replace(".", "_")}\`;
					if (!defs.some(def => def.includes(\`id="\${id}"\`))) defs.push(\`<filter id="\${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="\${n(blur / 2)}"/></filter>\`);
					output.push(rect({ x: r.x + dx - spread, y: r.y + dy - spread, width: r.width + spread * 2, height: r.height + spread * 2 }, parts[1], radius.map(v => v ? v + spread : 0), \`filter="url(#\${id})"\`));
				}
			}
			const background = backgrounds(style);
			if (background.at(-1).clip`],
		["			return output.join(\"\");\n		}\n		const metrics", "			return output.concat(hairlines).join(\"\");\n		}\n		const metrics"],
		// The slider's knob is white on a pale track, so it needs its rim and its shadow too.
		['r="${knob / 2}" fill="${escape(color(thumb))}"/>`;', 'r="${knob / 2 + .6}" fill="rgba(0, 0, 0, 0.10)"/><circle cx="${center}" cy="${n(r.y + r.height / 2 + .8)}" r="${knob / 2 + .2}" fill="rgba(0, 0, 0, 0.08)"/><circle cx="${center}" cy="${n(r.y + r.height / 2)}" r="${knob / 2}" fill="${escape(color(thumb))}"/>`;'],
		['"Dark-mode vector rendering of the plugin source UI."', '"Light-mode vector rendering of the plugin source UI."'],
	],
};

/** Apply a file's patches to its source, insisting that each matches exactly once. */
export function patch(name, source) {
	for (const [find, replace] of PATCHES[name] ?? []) {
		const count = source.split(find).length - 1;
		if (count !== 1) throw new Error(`patches.mjs: expected one match in ${name}, found ${count}: ${find.slice(0, 90)}`);
		source = source.replace(find, () => replace);
	}
	return source;
}
