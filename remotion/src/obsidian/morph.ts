import { clamp, ease, lerp } from "../lib/motion";
import type { Patch } from "./Obsidian";
import type { TakeData } from "./Take";

/**
 * The moment raw text turns into a callout. The app swaps the two in one step. Here
 * the words glide from where they were typed to where they end up, the marks are
 * gone at once, as in the app, the icon grows in their place, the colour spreads, and what follows moves along.
 *
 *   <Window take={t} state={s} patches={morphing(t, keys, f)} />
 */
const NEW = ".callout, .cs-inline-callout, .cs-heading-token";
const htmlOf = (take: TakeData, i: number) => take.states[i].l.map((n) => take.lines[n]).join("").replace(/<i class="film-caret">[^<]*<\/i>/g, "");
const wordsOf = (el: Element) => (el.matches(".callout") ? el.querySelector(".callout-title-inner") : el.matches(".cs-heading-token") ? el.closest(".cm-line")?.querySelector(".cs-heading-title") : el.querySelector(".cs-callout-payload")) as HTMLElement | null | undefined;
const text = (el?: Element | null) => (el?.textContent ?? "").replaceAll("\u2060", "").trim();
const sign = (el: Element) => `${el.className.split(" ")[0]}|${el.getAttribute("data-callout")}|${el.getAttribute("data-callout-metadata") ?? ""}|${text(wordsOf(el))}`;

interface Birth { at: number; before: string; names: string[] }
const known = new WeakMap<TakeData, Birth[]>();
/** Every state of a take in which a callout appears that was raw text one key before. */
const births = (take: TakeData) => {
	let list = known.get(take);
	if (!list) {
		list = [];
		const names = (html: string) => { const box = document.createElement("div"); box.innerHTML = html; return [...box.querySelectorAll(NEW)].map(sign); };
		const many = (i: number) => take.states[i].l.reduce((n, l) => n + (take.lines[l].match(/class="callout["\s]|cs-inline-callout |cs-heading-token /g)?.length ?? 0), 0);
		let was = many(0);
		for (let i = 1; i < take.states.length; i++) {
			const is = many(i);
			if (is > was) {
				const before = htmlOf(take, i - 1), old = names(before);
				list.push({ at: i, before, names: names(htmlOf(take, i)).filter((n) => { const j = old.indexOf(n); if (j >= 0) old.splice(j, 1); return j < 0; }) });
			}
			was = is;
		}
		known.set(take, list);
	}
	return list;
};

/** The place of `words` inside an element, as a range, with everything before and after it. */
const find = (root: Element, words: string) => {
	const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes: [Node, number][] = [];
	let all = "";
	while (walk.nextNode()) { nodes.push([walk.currentNode, all.length]); all += walk.currentNode.textContent; }
	const i = all.lastIndexOf(words); if (i < 0 || !words) return null;
	const spot = (n: number, end: boolean): [Node, number] => { const [node, from] = nodes.findLast(([, a]) => (end ? a < n : a <= n))!; return [node, n - from]; };
	const range = (a: number, b: number) => { const r = document.createRange(); r.setStart(...spot(a, false)); r.setEnd(...spot(b, true)); return r; };
	return { i, all, range };
};
const blend = (a: string, b: string, t: number) => `color-mix(in srgb, ${b} ${(100 * t).toFixed(2)}%, ${a})`;

export const morphing = (take: TakeData, keys: number[], frame: number, length = 24): Patch[] => {
	const live = births(take).filter((b) => frame >= keys[b.at] && frame < keys[b.at] + length);
	return live.length === 0 ? [] : [{ on: ".workspace-leaf.mod-active .cm-content", run: (content) => {
		const undo: (() => void)[] = [];
		const style = (el: Element | null | undefined, set: Record<string, string>) => {
			if (!el) return;
			const own = (el as HTMLElement).style, was = Object.keys(set).map((k) => [k, own.getPropertyValue(k), own.getPropertyPriority(k)]);
			for (const [k, v] of Object.entries(set)) own.setProperty(k, v, "important");
			undo.push(() => { for (const [k, v, how] of was) if (v) own.setProperty(k, v, how); else own.removeProperty(k); });
		};
		const home = content.getBoundingClientRect(), k = home.width / content.offsetWidth || 1;
		const place = (r: DOMRect | Range | Element) => { const b = r instanceof Range ? r.getClientRects()[0] ?? r.getBoundingClientRect() : r instanceof Element ? r.getBoundingClientRect() : r; return { x: (b.left - home.left) / k, y: (b.top - home.top) / k, w: b.width / k, h: b.height / k }; };
		const moves: (() => void)[] = [];
		for (const { before, at, names } of live) {
			const p = clamp((frame - keys[at] + 1) / length), t = ease.out(p), soon = clamp((p * length) / 4), tint = ease.soft(clamp(p / 0.5));
			const grown = 1 + 0.14 * Math.sin(Math.PI * clamp((p - 0.45) / 0.55)) - (1 - ease.soft(clamp((p - 0.16) / 0.38)));
			// The raw text once more, laid out in the same place, only to be measured.
			const raw = content.cloneNode(false) as HTMLElement;
			raw.innerHTML = before;
			raw.style.cssText += `;position:absolute;left:${content.offsetLeft}px;top:${content.offsetTop}px;width:${content.offsetWidth}px;visibility:hidden;pointer-events:none`;
			content.after(raw); undo.push(() => raw.remove());
			for (const name of names) {
				const el = [...content.querySelectorAll<HTMLElement>(NEW)].findLast((e) => sign(e) === name), words = el && wordsOf(el);
				if (!el || !words) continue;
				// Without a title of its own a callout is called like its type: then its name comes out of the marks.
				const type = el.getAttribute("data-callout")!, title = text(words), own = title.toLowerCase() !== type || [...raw.querySelectorAll<HTMLElement>(".cm-line")].some((l) => text(l).includes(`[!${type}`) && text(l).includes(title)), source = own ? title : type;
				const line = [...raw.querySelectorAll<HTMLElement>(".cm-line")].findLast((l) => text(l).includes(`[!${type}`) && text(l).includes(source));
				const hit = line && find(line, source); if (!line || !hit) continue;
				const inline = el.matches(".cs-inline-callout"), a = inline ? hit.all.lastIndexOf("[!", hit.i) : 0, b = hit.i + source.length;
				const was = place(hit.range(hit.i, b)), is = place(words), lineBox = place(line), whole = place(el);
				const from = getComputedStyle(hit.range(hit.i, b).startContainer.parentElement!), to = getComputedStyle(words), ends = { color: to.color, weight: to.fontWeight, back: getComputedStyle(el).backgroundColor };
				// The marks, in their own ink: they go in four frames, never pressed or bent, and the words never slide over them.
				const icon = (inline ? el : el.matches(".callout") ? el : el.closest(".cm-line")!)?.querySelector(".callout-icon, .cs-callout-icon");
				const ghosts: [Range, boolean][] = inline ? [[hit.range(a, hit.i), true], [hit.range(b, b + 1), false]] : [[hit.range(0, hit.i), true], ...(own ? [] : [[hit.range(b, b + 1), false] as [Range, boolean]])];
				// A box with more lines: they glide too, and their ">" goes. (Lines of one paragraph are told apart by `film-row` around each.)
				const below = [...el.querySelectorAll<HTMLElement>(".callout-content > *:not(:has(> .film-row)), .callout-content .film-row")].flatMap((part) => {
					const other = [...raw.querySelectorAll<HTMLElement>(".cm-line")].findLast((l) => l !== line && text(l).startsWith(">") && text(l).endsWith(text(part))), at = other && find(other, text(part));
					if (!at) return [];
					ghosts.push([at.range(0, at.i), false]);
					return [{ part, was: place(at.range(at.i, at.i + text(part).length)), is: place((find(part, text(part)) ?? at).range(0, text(part).length)) }];
				});
				for (const [marks, goes] of ghosts) {
					const spot = place(marks), host = marks.startContainer.parentElement!.closest<HTMLElement>(".cm-line")!, ghost = host.cloneNode(false) as HTMLElement;
					let ink: Node = marks.cloneContents();
					for (let up = marks.commonAncestorContainer instanceof Element ? marks.commonAncestorContainer : marks.commonAncestorContainer.parentElement!; up !== host; up = up.parentElement!) { const shell = up.cloneNode(false); shell.appendChild(ink); ink = shell; }
					ghost.append(ink);
					ghost.removeAttribute("data-callout"); ghost.classList.remove("cs-heading-callout");
					ghost.style.cssText = "position:absolute;left:0;top:0;margin:0;padding:0;text-indent:0;background:none;white-space:pre;width:max-content";
					raw.append(ghost);
					const all = document.createRange(); all.selectNodeContents(ghost);
					const off = place(all), hidden = goes ? Math.max(0, was.x - is.x) * t : 0;
					ghost.style.cssText += `;visibility:visible;left:${spot.x - off.x}px;top:${spot.y - off.y}px;transform:translateY(${(goes && !inline ? is.y - was.y : 0) * t}px);clip-path:inset(-4px ${hidden}px -4px -4px);opacity:${1 - soon}`;
				}
				const same = !inline || Math.abs(was.y - is.y) < 10;
				moves.push(() => {
					style(words, { display: inline ? "inline-block" : to.display === "inline" ? "inline-block" : to.display, transform: `translate(${(was.x - is.x) * (1 - t)}px, ${inline ? 0 : (was.y - is.y) * (1 - t)}px)`, color: blend(from.color, ends.color, tint), "font-weight": String(Math.round(lerp(Number(from.fontWeight), Number(ends.weight), t))) });
					style(icon, { transform: `scale(${Math.max(0, grown)})`, opacity: String(clamp((p - 0.16) / 0.1)) });
					for (const { part, was: x, is: y } of below) style(part, { transform: `translate(${(x.x - y.x) * (1 - t)}px, ${(x.y - y.y) * (1 - t)}px)` });
					style(el.closest(".cm-line")?.querySelector(".cs-fold-arrow"), { opacity: String(clamp((p - 0.6) / 0.4)) });
					if (el.matches(".callout")) {
						style(el.querySelector(".callout-content"), { overflow: "visible" });
						const last = below.at(-1)?.was, right = Math.max(was.x + was.w, last ? last.x + last.w : 0) + 8, foot = last ? last.y + last.h : lineBox.y + lineBox.h;
						const box = { l: lerp(lineBox.x, whole.x, t), t: lerp(lineBox.y, whole.y, t), r: lerp(right, whole.x + whole.w, t), b: lerp(foot, whole.y + whole.h, t) };
						style(el, { "clip-path": `inset(${box.t - whole.y}px ${whole.x + whole.w - box.r}px ${whole.y + whole.h - box.b}px ${box.l - whole.x}px round 4px)`, "background-color": blend("transparent", ends.back, tint) });
					} else if (inline) {
						const end = place(hit.range(b, b + 1)), gap = same ? Math.max(0, end.x + end.w - (whole.x + whole.w)) : 0;
						style(el, { "background-color": blend("transparent", ends.back, tint), "margin-right": `${gap * (1 - t)}px` });
					}
				});
			}
			// Everything below moves up or down to make room.
			const now = [...content.children], then = [...raw.children].filter((e) => !(e as HTMLElement).style.visibility);
			for (let n = 1; n <= Math.min(now.length, then.length); n++) {
				const one = now[now.length - n], old = then[then.length - n];
				if (one.querySelector(".callout") && !old.querySelector(".callout")) break;
				const dy = place(old).y - place(one).y;
				if (Math.abs(dy) > 0.5) moves.push(() => style(one, { transform: `translateY(${dy * (1 - t)}px)` }));
			}
		}
		for (const move of moves) move();
		return () => { for (const back of undo.reverse()) back(); };
	} }];
};
