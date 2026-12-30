import { useMemo, type CSSProperties } from "react";
import { useCurrentFrame } from "remotion";
import { At, Camera, Stage } from "../film/Camera";
import { DESK, Desk, onPhone, SIZES, type NoteKey } from "../film/Desk";
import { Phone } from "../film/Phone";
import { Window } from "../film/Window";
import { clamp, ease, lerp, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { cut } from "../obsidian/cut";
import { scene, take } from "../obsidian/library";
import { morphing } from "../obsidian/morph";
import { Obsidian, type Patch } from "../obsidian/Obsidian";
import { blink, rhythm, stateAt, Typing, type TakeData } from "../obsidian/Take";
import { film } from "../theme";
import { beat } from "../timing";
import { CARET } from "./S17";

/**
 * S18. "Make every note a little more you." The caret is all that is left of the button. The one
 * line we know comes out of it, gets its marks and turns red. The room around it is the desk of
 * the beginning, still plain. Its flag waves. Then, from that line, the looks spread over all four
 * notes, like a ring on water, and after it runs a second, faster ring: every icon hops for joy.
 */
export const stills = { flag: 147, joy: 282, desk: 326 };

/** The line has turned red. How much later everything after it begins, so that its flag can wave first. */
const RED = beat(2.58), FLAG = 10, late = (n: number) => beat(n) + FLAG;

// ---- The line, typed ---------------------------------------------------------------------------

/** The desk of S01, every window in its old place. */
const NOTE = DESK.weekly;
/** Inside the window of Weekly sync: where the text starts, the middle of the line about the deck, and the page the text is cut out with (32 px of margin around it). */
const TEXT = 32, LINE = 240.94, PAGE = { y: 120.1, w: 460, h: 300 };
/** The caret, one pixel of the app wide, stands right before the letter it is in front of. */
const ASIDE = -0.7;
/** The finished note once more, as something typed: its line is raw at first, letter by letter as the real editor showed it. */
const typedNote = (): TakeData => {
	const typed = take("unknown"), page = cut(scene("desk-weekly-special"), ".cm-contentContainer", PAGE), box = document.createElement("div");
	box.innerHTML = page.html;
	const rows = [...box.querySelector(".cm-content")!.children].map((row) => { row.classList.remove("cm-active"); return row.outerHTML; }), RED = rows.findIndex((row) => row.includes("cm-callout")), n = rows.length;
	const note = (own: number, below = RED + 1) => rows.map((_, i) => (i === RED ? own : i === RED + 1 ? below : i));
	return {
		scene: page, watch: [], bits: [], lists: [],
		lines: [...rows, '<div class="cm-line cm-active" dir="ltr"><i class="film-caret">\u2060</i><br></div>', ...typed.states.slice(0, 15).map((s) => typed.lines[s.l[0]])],
		states: [...typed.states.slice(0, 15).map((s, i) => ({ k: s.k, l: note(n + 1 + i) })), { k: "<ArrowDown>", l: note(RED, n) }],
		marks: { raw: 14, red: 15 },
	};
};

// ---- The wave ----------------------------------------------------------------------------------

/** The wave starts at the line about the deck, a moment after it has turned red. */
export const FROM = { x: NOTE.x + (TEXT + 90) * NOTE.k, y: NOTE.y + LINE * NOTE.k }, START = late(4.4);
const reach = (x: number, y: number) => START + Math.hypot(x - FROM.x, (y - FROM.y) * 1.15) / 30;

/** The second ring: when it leaves the line, and how an icon hops when it comes by. */
const JOY = 262, HOP = 22;
const hop = (f: number, x: number, y: number) => {
	const q = clamp((f - JOY - Math.hypot(x - FROM.x, y - FROM.y) / 58) / HOP), up = Math.sin(Math.PI * q) ** 2;
	return q > 0 && q < 1 ? `translateY(${-16 * up}%) rotate(${18 * Math.sin(2 * Math.PI * q) * (1 - q) * Math.min(1, q / 0.25)}deg) scale(${1 + 0.24 * up})` : undefined;
};

const blend = (a: string, b: string, t: number) => `color-mix(in srgb, ${b} ${(100 * t).toFixed(2)}%, ${a})`;
/** Callouts put on their looks as the wave passes them; before it, they are plain words in their place. */
const wave = (key: NoteKey, f: number): Patch => ({ on: ".cm-content", run: (content) => {
	const undo: (() => void)[] = [], place = DESK[key];
	const style = (el: Element | null, set: Record<string, string>) => {
		const own = (el as HTMLElement).style;
		for (const [k, v] of Object.entries(set)) {
			const was = own.getPropertyValue(k), how = own.getPropertyPriority(k);
			own.setProperty(k, v, "important");
			undo.push(() => (was ? own.setProperty(k, was, how) : own.removeProperty(k)));
		}
	};
	const page = content.closest("ob-html")!.getBoundingClientRect(), k = content.getBoundingClientRect().width / content.offsetWidth;
	const spot = (el: Element) => { const r = el.getBoundingClientRect(); return { x: (r.left - page.left) / k, y: (r.top - page.top) / k, w: r.width / k, h: r.height / k }; };
	/** The middle of the first words in an element, up and down. */
	const middleOf = (el: Element, use = (_: Node) => true) => { const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange(); while (walk.nextNode()) if (use(walk.currentNode)) { r.selectNodeContents(walk.currentNode); const b = r.getBoundingClientRect(); if (b.height) return (b.top + b.height / 2) / k; } return 0; };
	const em = parseFloat(getComputedStyle(content).fontSize) / 16, air = 10.4 * em;
	const all = [...content.querySelectorAll<HTMLElement>(".callout, .cs-inline-callout")].map((el) => { const at = spot(el); return { el, at, p: clamp((f - reach(place.x + at.x * place.k, place.y + (at.y + at.h / 2) * place.k)) / 30) }; });

	let up = 0;
	for (const { el, at, p } of all) {
		if (getComputedStyle(el).visibility === "hidden") continue;
		if (p >= 1) {
			const joy = hop(f, place.x + at.x * place.k, place.y + (at.y + at.h / 2) * place.k);
			if (joy) style(el.matches(".callout") ? el.querySelector(".callout-icon svg") : el.querySelector(".cs-callout-lead")!.firstElementChild, { transform: joy });
			continue;
		}
		const t = ease.out(p), soon = ease.soft(clamp(p / 0.55)), look = getComputedStyle(el), ink = getComputedStyle(el.closest(".cm-line") ?? content).color, icon = 1 + 0.16 * Math.sin(Math.PI * clamp((p - 0.4) / 0.6)) - (1 - ease.soft(clamp((p - 0.08) / 0.4)));
		if (el.matches(".callout")) {
			const words = el.querySelector(".callout-title-inner")!, is = spot(words), own = getComputedStyle(words);
			style(words, { display: "inline-block", transform: `translate(${(at.x - is.x) * (1 - t)}px, ${-air * (1 - t)}px)`, color: blend(ink, own.color, soon), "font-weight": String(Math.round(lerp(400, Number(own.fontWeight), t))) });
			style(el, { "clip-path": `inset(0 ${(at.w - is.w - 8) * (1 - t)}px ${2 * air * (1 - t)}px 0 round 4px)`, "background-color": blend("transparent", look.backgroundColor, soon) });
			style(el.querySelector(".callout-icon"), { transform: `scale(${icon})`, opacity: String(clamp(p * 6)) });
			// What follows stands one plain line higher until there is a box to make room for.
			const row = [...content.children].find((c) => c.contains(el))!;
			style(row, { transform: `translateY(${-up}px)` });
			up += 2 * air * (1 - t);
			for (let next = row.nextElementSibling; next; next = next.nextElementSibling) if (!next.querySelector(".callout")) style(next, { transform: `translateY(${-up}px)` });
		} else {
			// The pill grows around the words: its ends, its icon, and the words themselves, which are a tenth smaller in it.
			const size = parseFloat(look.fontSize), top = parseFloat(look.top) || 0, line = el.closest<HTMLElement>(".cm-line")!, lead = el.querySelector(".cs-callout-lead");
			const shape = (t: number, y: number) => ({ "font-size": `${lerp(16 * em, size, t)}px`, "line-height": `${size * 1.4}px`, padding: `${size * 0.05}px ${size * 0.5 * t}px`, gap: `${size * 0.3 * t}px`, top: `${y}px` });
			style(line, { height: `${spot(line).h}px` });
			style(lead, { width: `${size * t}px`, height: `${size}px`, "justify-content": "center" });
			style(el, shape(0, top));
			const plain = middleOf(line, (n) => !el.contains(n)) - middleOf(el);
			style(el, { ...shape(t, lerp(top + plain, top, t)), color: blend(ink, look.color, soon), "background-color": blend("transparent", look.backgroundColor, soon), "font-weight": String(Math.round(lerp(400, Number(look.fontWeight), t))), ...(line.dataset.task === "x" ? { "text-decoration": `line-through ${blend(ink, "transparent", soon)}` } : {}) });
			style(lead!.firstElementChild, { transform: `scale(${icon})`, opacity: String(clamp(p * 6)) });
		}
	}
	return () => { for (const back of undo.reverse()) back(); };
} });

// ---- The desk ----------------------------------------------------------------------------------

const PLAIN: Record<NoteKey, string> = { monday: "desk-monday-special", weekly: "desk-weekly-special", todo: "desk-todo-special", ideas: "phone-ideas-special" };
/** The list would touch the edge of the frame twice: its longest callout stays plain words, and it ends before the frame does. */
const LIST: Patch[] = [
	{ on: ".cs-inline-callout", nth: 1, run: (el) => { const words = document.createTextNode(el.textContent!); el.replaceWith(words); return () => words.replaceWith(el); } },
	{ on: ".cm-content > .cm-line:nth-child(n + 15)", style: { visibility: "hidden" } },
	// "Call the bank" is done. The app strikes only the space before a pill through; it would look like a stray dash.
	{ on: ".cm-line", nth: 6, attrs: { "data-task": "x" }, style: { textDecorationColor: "transparent" } },
	{ on: ".task-list-item-checkbox", nth: 6, attrs: { checked: "", "data-task": "x" } },
];
/** Every window gives a little when the wave goes under it. */
const sway = (key: NoteKey, f: number) => { const p = DESK[key], d = (f - reach(p.x + 200 * p.k, p.y + 200 * p.k)) / 60; return d > 0 && d < 1.4 ? -9 * Math.sin(d * 15) * Math.exp(-d * 5) : 0; };
/** Everything around the line. S19 begins with it, so it is drawn for any frame `f` of this shot, also later ones. */
export const Room: React.FC<{ f: number }> = ({ f }) => (
	<Desk
		move={(key) => ({ y: DESK[key].y + sway(key, f) })}
		note={(key) => key === "ideas"
			? <Phone time="2:09" h={900}><Obsidian scene={onPhone(scene(PLAIN.ideas))} theme="dark" patches={[wave(key, f)]} /></Phone>
			: <Window scene={scene(PLAIN[key])} size={SIZES[key]} patches={[...(key === "weekly" ? [{ on: ".cm-callout", style: { visibility: "hidden" } } as Patch] : key === "todo" ? LIST : []), wave(key, f)]} />}
	/>
);

/** The line in its place on the desk: raw, then the red callout. */
export const DeckLine: React.FC<{ f: number }> = ({ f }) => {
	const note = useMemo(typedNote, []), keys = useMemo(() => rhythm(note, { at: beat(0.86), seed: 4, hit: { raw: beat(2.14), red: RED } }), [note]);
	const state = stateAt(keys, f), out = ramp(f, beat(0.1), 32, ease.camera), near = 1 - ramp(f, late(2.7), beat(2.2), ease.camera);
	// Once it has grown, the flag waves around its pole: soft at first, then less and less. In the end it hops first.
	const wind = f - RED - 24, blow = clamp(wind / 10) * (1 - clamp(wind / 40)), joy = hop(f, FROM.x, FROM.y), flag = wind > 0 && wind < 40 ? `skewY(${(-17 * Math.sin(wind / 3.2) * blow).toFixed(3)}deg) scaleX(${(1 - 0.1 * Math.sin(wind / 3.2) ** 2 * blow).toFixed(4)})` : joy;
	return (
		<At x={NOTE.x} y={NOTE.y + PAGE.y * NOTE.k + sway("weekly", f)} scale={NOTE.k} z={5}>
			<Typing take={note} state={state} background="none" caret={blink(f, state ? keys[state] : 0)} caretColor={film.accent} caretWidth={lerp(1.6, 1, near)}
				patches={[
					...morphing(note, keys, f),
					// From the last frame of its growing on the icon is turned by a hair: standing straight it would be rounded to a whole pixel, and its pole would jump.
					...(f >= RED + 23 ? [{ on: ".callout-icon", style: { transform: "rotate(0.02deg)" } }] : []),
					{ on: ".cm-content > *", style: (_, el) => (el.matches(".cm-callout, .cm-active, .HyperMD-quote") ? null : { visibility: "hidden" }) },
					{ on: ".film-caret", style: { left: ASIDE } },
					...(flag ? [{ on: ".callout-icon svg", style: { transformOrigin: joy ? "50% 50%" : "17% 92%", transform: flag } }] : []),
					...(out < 1 ? [{ on: ".cm-active", html: `<i class="film-caret">\u2060</i><span style="display:inline-block;clip-path:inset(-9px -9px -9px 0)"><span style="display:inline-block;transform:translateX(${-101 * (1 - out)}%)">Send the deck by Friday</span></span>` }] : []),
					{ on: ".HyperMD-quote", style: { "--blockquote-border-color": "rgba(136,105,241,.32)" } as CSSProperties },
				]} />
		</At>
	);
};

const Shot: React.FC = () => {
	const f = useCurrentFrame(), b = beat;
	// Where the line stands in the frame: the camera follows it, first close, then until the whole desk is there.
	const world = (x: number) => NOTE.x + (TEXT + x) * NOTE.k, middle = lerp(lerp(world(0.46), world(90.5), ramp(f, b(0.12), 40, ease.camera)), world(140.5), ramp(f, b(0.86), b(1.3), ease.inOut));
	const back = ramp(f, late(2.66), b(2.4), ease.camera), y = NOTE.y + LINE * NOTE.k, zoom = Math.exp(lerp(Math.log(CARET.h / (20 * NOTE.k)), 0, back));
	const cam = { x: middle - (lerp(960, middle, back) - 960) / zoom, y: y - (lerp(540, y, back) - 540) / zoom, zoom, rotate: back > 0 && back < 1 ? 0.01 : 0 };
	return (
		<Stage>
			<Camera {...cam}>
				<div style={{ isolation: "isolate", opacity: ramp(f, late(2.74), 40, ease.soft) }}>{f > late(2.7) && <Room f={f} />}</div>
				<DeckLine f={f} />
			</Camera>
		</Stage>
	);
};
export const S18: React.FC = () => <Ready><Shot /></Ready>;
