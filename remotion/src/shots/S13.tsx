import { useRef } from "react";
import { Easing, useCurrentFrame } from "remotion";
import { Camera, Stage } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { ease, lerp, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { take } from "../obsidian/library";
import { Obsidian, type Patch } from "../obsidian/Obsidian";
import { blink, stateAt, Typing } from "../obsidian/Take";
import { film } from "../theme";
import { beat, SHOTS } from "../timing";
import { CAM, LINE, seen, SIDE, SIZE, view } from "./S12";

/**
 * S13. Everything but the headings folds away, and the note is its own outline: five bars,
 * and beside them, line by line and equally large, the five rows of the app's Outline. The
 * same rows then glide under the caret, the sidebar behind them comes along and is their box,
 * and they are the list of links. The hand picks one. The caret of the finished link grows into
 * the line of S14.
 */
const AT = { tab: beat(0.4), fold: [beat(0.35), beat(1.15), beat(1.6), beat(2.05), beat(2.5)], leave: 146, fly: 154, land: 200, keys: [168, 178, 188], down: 230, enter: 284, link: 304, line: 367 };
export const stills = { outline: 140, box: 180, list: 250, link: 330 };

/** The sidebar gets this wide, the rows of the outline this much larger: then every row stands beside its bar. */
const PANEL = 346, K = 1.829, LIFT = 78.9;
/** The sentence with its list, and the finished link alone. In the take's pixels. */
const LIST = { x: 262, y: 800.4, zoom: 4.5 }, LINK = { x: 182, y: 711.6, zoom: 7.4 };
/** The caret behind the finished link, in the take's pixels. It becomes the line of S14: its place and width in the frame. */
const CARET = { x: 264.4, w: 1.1, h: 20 };
export const BEAM = { x: 960 + (CARET.x - LINK.x) * LINK.zoom, w: 6 };
/** What turns into what, as left, top, right and bottom: the sidebar under its tabs and its lit row in the app's pixels, the list and its lit row in the take's. */
const PANEL_BOX = [494, 39, 860, 680], PANEL_ROW = [506, 162.9, 828, 208.65], LIST_BOX = [206, 725, 423, 904], LIST_ROW = [213, 732, 416, 764];
/** The pace of that one movement: no haste in the middle. */
const CALM = Easing.bezier(0.45, 0, 0.4, 1);
/** The browser puts the edges of a box on whole pixels. Drawn this many times too large and made small again, it can stand anywhere. */
const FINE = 32;
const Plate: React.FC<{ edges: number[]; radius: number; color: string; corner?: string; line?: number; lift?: number }> = ({ edges: [l, t, r, b], radius, color, corner, line = 0, lift = 0 }) => (
	<div style={{ position: "absolute", transformOrigin: "0 0", transform: `scale(${1 / FINE})`, left: 0, top: 0 }}>
		<div style={{ position: "absolute", left: l * FINE, top: t * FINE, width: (r - l) * FINE, height: (b - t) * FINE, borderRadius: radius * FINE, cornerShape: corner, background: color, boxShadow: line ? `inset 0 0 0 ${line * FINE}px #e4e4e4, ${[[1, 2, 0.028], [3.4, 6.7, 0.042], [15, 30, 0.07]].map(([y, blur, k]) => `0 ${y * FINE}px ${blur * FINE}px rgba(0,0,0,${k * lift})`).join(", ")}` : undefined } as React.CSSProperties} />
	</div>
);

const ROWS = ".mod-right-split [data-type=outline]";
/** Every row and icon of the outline and of the list on a whole pixel. The browser would round each by itself, and it would not stand where it is measured. */
const WHOLE_ROWS: Patch[] = [
	{ on: `${ROWS} .tree-item-self`, style: { lineHeight: "17px" } },
	{ on: `${ROWS} .tree-item-children > div:not([class]), ${ROWS} div:not([class]) > div:not([class])`, style: { height: 0 } },
	{ on: `${ROWS} .tree-item-inner svg`, style: { position: "relative", top: 0.375 } },
];
const WHOLE_LIST: Patch[] = [
	{ on: ".suggestion-container", style: { left: LIST_BOX[0], top: LIST_BOX[1], width: LIST_BOX[2] - LIST_BOX[0] } },
	{ on: ".suggestion-item", style: { lineHeight: "20px", whiteSpace: "nowrap" } },
	{ on: ".suggestion-title svg", style: { position: "relative", top: 0.125 } },
];
const css = (el: Element, set: Record<string, string | number>) => { for (const [k, v] of Object.entries(set)) (el as HTMLElement).style.setProperty(k, String(v), "important"); };
/** Lets the words of a row move apart from its icon. */
const loose = (el: Element) => {
	const words = [...el.childNodes].at(-1)!, span = document.createElement("span");
	span.style.display = "inline-block"; words.replaceWith(span); span.append(words);
	return span;
};
const style = (el: Element) => { const s = getComputedStyle(el); return { color: s.color, weight: s.fontWeight, size: parseFloat(s.fontSize) }; };
const middle = (r: DOMRect) => ({ x: r.left, y: r.top + r.height / 2, w: r.width });
/** Icon and words of one row, `q` of the way from another row or heading (0) to their own place (1). */
const glide = (row: Element, other: HTMLElement, q: number, arc = 0) => {
	const icon = row.querySelector("svg")!, words = loose(row), range = document.createRange(), old = getComputedStyle(other), own = { ...style(words) };
	range.selectNodeContents(other.lastChild!);
	css(words, { "white-space": "nowrap", "font-weight": lerp(Number(old.fontWeight), Number(own.weight), q) });
	const a = middle(icon.getBoundingClientRect()), b = middle(words.getBoundingClientRect()), A = middle(other.closest(".cm-line, .tree-item")!.querySelector(".cs-callout-icon svg")!.getBoundingClientRect()), B = middle(range.getBoundingClientRect());
	const unit = b.w / words.offsetWidth, was = other.getBoundingClientRect().width / other.offsetWidth, size = (parseFloat(old.fontSize) * was) / (own.size * unit);
	const move = (x: number, y: number, s: number) => ({ "transform-origin": "0 50%", transform: `translate(${(x * (1 - q)) / unit}px, ${(y * (1 - q) - Math.sin(Math.PI * q) * arc) / unit}px) scale(${lerp(s, 1, q)})` });
	css(icon, move(A.x - a.x, A.y - a.y, A.w / a.w));
	css(words, { ...move(B.x - b.x, B.y - b.y, size), color: `color-mix(in srgb, ${own.color} ${q * 100}%, ${old.color})` });
	return () => { icon.removeAttribute("style"); words.replaceWith(...words.childNodes); };
};
/** In the outline the icon stands a little lower beside its words than in the list. */
const SINK = 0.308;
/** A row of the list, `q` of the way from the row of the outline it was. Icon and words have the same proportions in both: only place, size and ink change, and the cut of the letters (Inter has its own for every size). */
const travel = (title: HTMLElement, row: Element, q: number, zoom: number) => {
	const icon = title.querySelector("svg")!, from = row.querySelector("svg")!.getBoundingClientRect(), to = icon.getBoundingClientRect(), home = title.getBoundingClientRect();
	const size = lerp(from.width / to.width, 1, q), sink = SINK * (1 - q), own = style(title);
	const x = lerp(from.left, to.left, q) - home.left - (to.left - home.left) * size, y = lerp(from.top, to.top, q) - home.top - (to.top - home.top + sink * zoom) * size;
	css(title, { "transform-origin": "0 0", transform: `translate(${x / zoom}px, ${y / zoom}px) scale(${size})`, "font-variation-settings": `"opsz" ${lerp(14, own.size, q)}`, color: `color-mix(in srgb, ${own.color} ${100 * q}%, ${style(row).color})` });
	css(icon, { transform: `translateY(${sink}px)` });
	return () => { title.removeAttribute("style"); icon.style.removeProperty("transform"); };
};

const tap = (f: number, at: number) => ramp(f, at - 5, 5) * (1 - ramp(f, at + 3, 11));

const Shot: React.FC = () => {
	const f = useCurrentFrame(), outline = useRef<HTMLDivElement>(null);
	const grow = ramp(f, beat(0.55), 34, ease.camera), folds = AT.fold.map((at) => ramp(f, at, 24, ease.camera)), flights = AT.fold.map((at) => ramp(f, at + 7, 30, ease.camera));
	// The note goes, and with it the rows of tabs on both sides; the sidebar becomes the list.
	const leave = ramp(f, AT.leave, 24, ease.inOut), gone = ramp(f, AT.leave, 14, ease.soft), fly = ramp(f, AT.fly, AT.land - AT.fly, CALM);

	// Slowly nearer, so that the folded note never stands still; and the bars above note and outline go, they are not needed.
	const push = 1 + 0.03 * ramp(f, AT.fold[1], AT.land - AT.fold[1], ease.linear), bare = 1 - ramp(f, AT.fold[3], 24, ease.soft);

	const patches: Patch[] = [
		{ on: ".app-container", style: { "--file-line-width": `${LINE}px` } as React.CSSProperties },
		{ on: ".status-bar, .collapse-indicator", style: { display: "none" } },
		{ on: ".mod-right-split", style: { width: lerp(SIDE, PANEL, grow), overflow: "visible", contain: "none" } },
		...(f >= AT.tab + 2 ? [
			{ on: ".mod-right-split .nav-header", style: { opacity: ramp(f, AT.tab + 2, 8, ease.soft) * bare } },
			{ on: ".mod-root .view-header", style: { opacity: bare } },
			{ on: ".mod-right-split :has(.tree-item-self), .tree-item-self, .tree-item-inner", style: { overflow: "visible", contain: "none" } },
			{ on: ".mod-right-split .view-content > div", style: { width: (PANEL - 24) / K, transformOrigin: "0 0", transform: `translateY(${LIFT * grow}px) scale(${lerp(1, K, grow)})` } },
			...WHOLE_ROWS,
			{ on: ".mod-right-split .tree-item-children", nth: 0, style: { borderColor: "transparent", "--nav-indentation-guide-color": `color-mix(in srgb, #d4d4d4 ${100 * ramp(f, AT.fold[4], 40)}%, transparent)` } as React.CSSProperties },
			// Everything between the headings folds up, from the top down.
			{ on: ".mod-root .cm-content", run: (el: HTMLElement) => {
				let k = -1; const undo: (() => void)[] = [];
				for (const c of [...el.children] as HTMLElement[]) {
					const was = c.getAttribute("style"); undo.push(() => (was == null ? c.removeAttribute("style") : c.setAttribute("style", was)));
					if (c.matches(".HyperMD-header")) {
						k++;
						if (k === 0 || !folds[k]) continue;
						const arrow = c.querySelector<HTMLElement>(".cs-fold-arrow")!, dots = document.createElement("span");
						dots.className = "cm-foldPlaceholder"; dots.textContent = "…"; css(dots, { opacity: folds[k] }); arrow.after(dots);
						css(arrow, { rotate: `${-90 * folds[k]}deg` });
						undo.push(() => { dots.remove(); arrow.style.removeProperty("rotate"); });
					} else if (folds[k] && !c.nextElementSibling?.matches(".HyperMD-header")) {
						const left = 1 - folds[k], own = getComputedStyle(c), pad = (v: string) => `${parseFloat(v) * left}px`;
						css(c, { height: `${c.offsetHeight * left}px`, "padding-top": pad(own.paddingTop), "padding-bottom": pad(own.paddingBottom), "box-sizing": "border-box", "min-height": 0, overflow: "hidden", opacity: Math.max(0, 1 - folds[k] * 1.6) });
					}
				}
				return () => undo.forEach((back) => back());
			} },
			// Each heading sends its icon and its words over into its row.
			{ on: `${ROWS} .tree-item-self`, run: (row: HTMLElement, i: number) => {
				const q = flights[i], was = row.getAttribute("style");
				if (q === 0) css(row, { visibility: "hidden" });
				else if (q < 1) css(row, { "background-color": "transparent", "white-space": "nowrap" });
				const arrow = row.querySelector<HTMLElement>(".collapse-icon"); if (arrow) arrow.style.opacity = String(ramp(q, 0.7, 0.3, ease.linear));
				const head = row.closest(".workspace")!.querySelectorAll<HTMLElement>(".mod-root .cs-heading-title")[i], bar = [head, head.closest(".cm-line")!.querySelector<HTMLElement>(".cs-heading-token")!];
				const back = q > 0 && q < 1 ? glide(row.querySelector(".tree-item-inner")!, head, q, 26) : undefined;
				// The bar's own words are the ones that leave; then they are there again.
				if (back) for (const el of bar) el.style.opacity = String(ramp(q, 0.3, 0.4, ease.linear));
				return () => { back?.(); for (const el of bar) el.style.opacity = ""; if (arrow) arrow.style.opacity = ""; row.setAttribute("style", was ?? ""); };
			} },
		] : []),
	];

	// ---- The link ----------------------------------------------------------------------
	const link = take("link"), keys = link.states.map((_, i) => (i < 16 ? -Infinity : i < 19 ? AT.keys[i - 16] : i === 19 ? AT.keys[2] + 1 : i === 20 ? AT.down : i === 21 ? AT.enter : AT.link)), state = stateAt(keys, f);
	const end = SHOTS.S13.durationInFrames - 1, near = 0.95 * ramp(f, AT.enter + 2, 52, ease.camera) + 0.05 * ramp(f, AT.link, end - AT.link, ease.linear), beam = ramp(f, AT.line, end - AT.line, ease.inOut);
	const cam = { x: lerp(LIST.x, LINK.x, near), y: lerp(LIST.y, LINK.y, near), zoom: Math.exp(lerp(Math.log(LIST.zoom), Math.log(LINK.zoom), near)), rotate: 0.01 };
	// With the link finished the film draws the caret itself, and the same bar grows into the line.
	const bar = { x: lerp(960 + (CARET.x - cam.x) * cam.zoom, Math.round(BEAM.x), beam), y: lerp(540 + (LINK.y - cam.y) * cam.zoom, 540, beam), w: lerp(CARET.w * cam.zoom, BEAM.w, beam), h: lerp(CARET.h * cam.zoom, 1100, beam) };

	// ---- The sidebar turns into the list -------------------------------------------------
	// One movement for all of it: the grey plate closes into the white box, and its rows and the lit one go with it. The upper edge is a little ahead, so that it never touches the sentence.
	const app = { x: CAM.x + (push - 1) * 260, y: CAM.y - 40, zoom: CAM.zoom * push, rotate: 0.01 }, across = (v: number, i: number) => (i % 2 ? cam.y + ((v - app.y) * app.zoom) / cam.zoom : cam.x + ((v - app.x) * app.zoom) / cam.zoom);
	const plate = PANEL_BOX.map((v, i) => lerp(across(v, i), LIST_BOX[i], i === 1 ? 1 - (1 - fly) ** 2 : fly)), lit = PANEL_ROW.map((v, i) => lerp(across(v, i), LIST_ROW[i], fly));
	const list = f >= AT.leave && f < AT.enter ? link.lists[f < AT.down ? 2 : 3] : null, tags = ramp(f, AT.land - 6, 16, ease.soft);

	const go = ramp(f, AT.tab + 8, 40, ease.camera), tab = seen(SIZE.w - SIDE + 115, 19.5), sit = { x: 1210, y: 478 };
	const pick = ramp(f, AT.down - 14, 40, ease.camera), off = ramp(f, AT.enter + 6, 34, ease.camera);
	const hand = f < AT.leave ? { x: lerp(tab.x, 1990, go), y: lerp(tab.y + 97, 620, go), press: tap(f, AT.tab) } : { x: lerp(lerp(2010, sit.x, pick), 1640, off), y: lerp(lerp(540, sit.y, pick), 1240, off), press: tap(f, AT.enter) };
	return (
		<Stage color="#ffffff" dots={0}>
			{list && fly < 1 && (
				<Camera {...cam}>
					<Plate edges={plate} radius={8 * fly} color={`rgb(${Array(3).fill(Math.round(lerp(246, 255, fly)))})`} line={lerp(app.zoom / cam.zoom, 1, fly)} lift={fly} />
					<Plate edges={lit} radius={lerp((8 * K * app.zoom) / cam.zoom, 4, fly)} color="rgba(0,0,0,.067)" corner="superellipse(1.33)" />
				</Camera>
			)}
			{fly < 1 && (
				<div ref={outline} style={{ position: "absolute", inset: 0 }}>
					<Camera {...app}>
						<Obsidian scene={view(f < AT.tab + 2 ? "find-3" : "outline")} background={list ? "none" : undefined} patches={[
							...patches,
							// From here on the sidebar's ground and its rows are drawn as the list they become. Only its tabs are left, and go.
							...(list ? [
								{ on: ".app-container", style: { background: "transparent" } },
								{ on: ".mod-root", style: { opacity: 1 - gone, transform: `translateX(${-60 * leave}px)` } },
								{ on: ".mod-right-split", style: { "--background-secondary": "transparent", background: "transparent", "--divider-color": `color-mix(in srgb, #e4e4e4 ${100 * (1 - gone)}%, transparent)` } as React.CSSProperties },
								{ on: ".mod-right-split .workspace-tab-header-container", style: { backgroundColor: "#f6f6f6", opacity: 1 - gone } },
								{ on: `${ROWS} .collapse-icon`, style: { opacity: 1 - gone } },
								{ on: `${ROWS} .tree-item-self`, style: { backgroundColor: "transparent" } },
								{ on: `${ROWS} .tree-item-inner`, style: { opacity: 0 } },
							] : []),
						]} />
					</Camera>
				</div>
			)}
			{f >= AT.leave && (
				<Camera {...cam}>
					<div style={{ opacity: ramp(f, AT.leave + 10, 12, ease.soft) * (1 - ramp(f, AT.line, 12, ease.soft)) }}>
						<Typing take={link} state={Math.max(15, state)} list={false} background="none" caret={f >= AT.link ? 0 : state > 17 && f < AT.down ? 1 : blink(f, state < 16 ? -99 : keys[state])} caretColor={film.accent} caretWidth={CARET.w} patches={[
							{ on: ".app-container", style: { "--background-primary": "transparent", "--background-secondary": "transparent", background: "transparent" } as React.CSSProperties },
							// As an area that can scroll, the browser would draw it apart, a little soft and only on whole pixels.
							{ on: ".cm-scroller", style: { overflow: "clip" } },
							{ on: ".inline-title, .view-header, .workspace-tab-header-container, .status-bar", style: { opacity: 0 } },
							// The sentence alone, held at its height: the lines above it are not equally tall in a 4K film.
							{ on: ".cm-content", style: { paddingTop: 545.69 } },
							{ on: ".cm-content > *:not(.cm-active)", style: { display: "none" } },
						]} />
					</div>
					{list && <Obsidian scene={{ ...link.scene, html: list.html }} background="none" patches={[
						...WHOLE_LIST,
						...(tags < 1 ? [{ on: ".suggestion-aux", style: { opacity: tags } }] : []),
						...(fly < 1 ? [
							{ on: ".suggestion-container, .suggestion, .suggestion-item, .suggestion-content", style: { background: "transparent", borderColor: "transparent", boxShadow: "none", overflow: "visible" } },
							{ on: ".suggestion-title", run: (title: HTMLElement, i: number) => travel(title, outline.current!.querySelectorAll(`${ROWS} .tree-item-inner`)[i], fly, cam.zoom) },
						] : []),
					]} />}
				</Camera>
			)}
			{f >= AT.link && <Plate edges={[bar.x - bar.w / 2, bar.y - bar.h / 2, bar.x + bar.w / 2, bar.y + bar.h / 2]} radius={bar.w / 2} color={film.accent} />}
			{(f < AT.leave || f > AT.down - 14) && f < AT.enter + 46 && <Cursor {...hand} kind="hand" size={104} />}
		</Stage>
	);
};
export const S13: React.FC = () => <Ready><Shot /></Ready>;
