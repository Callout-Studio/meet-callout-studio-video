import type { Scene } from "./Obsidian";

const parsed = new WeakMap<Scene, Document>();
const page = (scene: Scene) => {
	let doc = parsed.get(scene);
	if (!doc) { doc = new DOMParser().parseFromString(`<body>${scene.html}</body>`, "text/html"); parsed.set(scene, doc); }
	return doc;
};

/**
 * One element of a scene by itself: a callout, a menu, a button. It keeps every
 * rule it had inside the app, because its ancestors stay around it as empty
 * shells. `w` is how wide it may be, in the app's own pixels.
 */
export const cut = (scene: Scene, on: string, { nth = 0, w = scene.w, h = 100 }: { nth?: number; w?: number; h?: number } = {}): Scene => {
	const el = [...page(scene).querySelectorAll(on)].at(nth);
	if (!el) throw new Error(`Nothing to cut: "${on}" number ${nth}`);
	let node = el.cloneNode(true) as Element;
	node.setAttribute("data-part", "");
	for (let up = el.parentElement; up && up.tagName !== "BODY"; up = up.parentElement) {
		const shell = up.cloneNode(false) as Element;
		shell.setAttribute("data-shell", ""); shell.append(node); node = shell;
	}
	return { ...scene, x: 0, y: 0, w, h, html: node.outerHTML };
};

/** How many elements of a scene match. */
export const count = (scene: Scene, on: string) => page(scene).querySelectorAll(on).length;
/** The text of one element of a scene. */
export const textOf = (scene: Scene, on: string, nth = 0) => [...page(scene).querySelectorAll(on)].at(nth)?.textContent ?? "";
