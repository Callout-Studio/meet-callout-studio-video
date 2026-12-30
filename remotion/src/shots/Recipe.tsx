import lucide from "../data/lucide.json";
import { At, Camera } from "../film/Camera";
import { Window } from "../film/Window";
import { clamp, ease, lerp, ramp } from "../lib/motion";
import { take } from "../obsidian/library";
import { morphing } from "../obsidian/morph";
import type { Patch } from "../obsidian/Obsidian";
import { blink, rhythm, stateAt, type TakeData } from "../obsidian/Take";
import { colors, film, tint } from "../theme";
import { FLAT, HAIR } from "./S01";

/**
 * The end of S06. "Already typing? Make one on the spot." A recipe is written already, all but
 * its first line. The caret comes to that line and types a callout that does not exist yet. The
 * plugin's list gets shorter with every letter, until only Create "recipe" is left. Enter: the
 * plugin writes the title and goes to the line below it. The caret leaves, and the recipe becomes
 * a coral callout with a chef's hat, and the hat hops for joy. The camera dives into its coral.
 *
 * All its frames are counted from the moment the plane has left the picture; the camera is still
 * on its way here then.
 */
const COME = 14, OPEN = 48, TYPED = 112, ENTER = 148, LEAVE = 182, HOP = 214, DIVE = 261;
/** How far the recipe is alone in the picture. It begins while the camera arrives, so that the way here never stops. */
export const closing = (f: number) => ramp(f, -10, 112, ease.inOut);

const CORAL = colors.coral;
/** The note's window: narrow, and even narrower for the callout, so that it fills the frame. Nobody sees the edges by then. */
const SIZE: [number, number] = [360, 560], CARD: [number, number] = [268, 560];
/** The text starts 68 px further left than in the take, and so does the list. */
const SHIFT = 32 - 100;

/** The hat, once the callout is finished: it ducks, hops, tilts in the air, and gives a little where it lands. */
const hat = (f: number) => {
	const air = clamp((f - HOP - 6) / 15), duck = ramp(f, HOP, 6, ease.soft) * (1 - ramp(f, HOP + 5, 4, ease.soft)), give = f > HOP + 21 ? Math.sin((f - HOP - 21) / 2.4) * Math.exp(-(f - HOP - 21) / 4) : 0, low = 0.2 * duck + 0.16 * give;
	return `translateY(${(-9 * 4 * air * (1 - air)).toFixed(3)}px) rotate(${(0.02 - 17 * Math.sin(Math.PI * air)).toFixed(3)}deg) scale(${1 + low * 0.6}, ${1 - low})`;
};

/** Where the typed word stands: the list closes towards it. */
const WORD = { x: 80, y: 225 };

/** What is written below the line of the callout. */
const LIST = ["500 g flour", "350 g water", "10 g salt"];

/** The plugin's list for the letters typed so far, made of the rows of its full list (AutoComplete.getSuggestions): every callout with them in its name or in an id, the first match bold; and a last row that creates one. */
const listFor = (full: string, typed: string) => {
	const box = document.createElement("div"), has = (el: Element) => el.textContent!.toLowerCase().includes(typed);
	box.innerHTML = full;
	const bold = (el: Element) => { const text = el.textContent!, at = text.toLowerCase().indexOf(typed); if (at >= 0) el.innerHTML = `${text.slice(0, at)}<span class="suggestion-highlight">${text.slice(at, at + typed.length)}</span>${text.slice(at + typed.length)}`; };
	const create = box.querySelector(".callout-studio-suggestion-create-new")!, line = box.querySelector(".cs-suggestion-separator")!;
	for (const row of box.querySelectorAll(".suggestion-item")) {
		row.classList.remove("is-selected");
		if (row === create) continue;
		const name = row.querySelector(".callout-studio-suggestion-name")!, ids = [...row.querySelectorAll(".callout-studio-suggestion-id-item")], hits = ids.filter(has);
		if (!has(name) && !hits.length) { row.remove(); continue; }
		if (hits.length) for (const id of ids) if (!hits.includes(id)) id.remove();
		hits.at(-1)?.replaceChildren(hits.at(-1)!.textContent!.replace(/, $/, ""));
		for (const el of [name, ...hits]) bold(el);
	}
	create.querySelector(".callout-studio-suggestion-name")!.textContent = `Create "${typed}"`;
	const first = box.querySelector(".suggestion-item")!;
	first.classList.add("is-selected");
	if (first === create) line.remove();
	return { html: box.innerHTML, box: [] };
};

/** The take, with the rest of the recipe below the line that is typed, and at the end the finished callout. */
const script = ((): TakeData => {
	const t = take("recipe"), caret = '<i class="film-caret">\u2060</i>';
	const hat = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="svg-icon lucide-chef-hat">${(lucide as Record<string, string>)["chef-hat"]}</svg>`;
	// A line of the callout: with the caret in it its ">" shows, without it the app hides the sign.
	const quoted = (sign: string, words: string, own: boolean, title = false) => `<div class="cm-line${own ? " cm-active" : ""}${title ? " HyperMD-callout" : ""} HyperMD-quote HyperMD-quote-1" dir="ltr" style="text-indent: -14px; padding-inline-start: 14px;"><span class="cm-formatting cm-formatting-quote cm-formatting-quote-1${title ? " cm-hmd-callout" : ""} cm-quote cm-quote-1">${own ? "&gt;" : '<span class="cm-transparent">&gt;</span>'} ${sign}</span><span class="cm-quote cm-quote-1">${own ? caret : ""}${words}</span></div>`;
	const callout = `<div class="cm-embed-block cm-callout"><div class="markdown-rendered show-indentation-guide"><div class="callout" data-callout="recipe" data-callout-fold="" data-callout-metadata=""><div class="callout-title" dir="auto"><div class="callout-icon">${hat}</div><div class="callout-title-inner">Recipe</div></div><div class="callout-content"><p dir="auto">${LIST.map((words) => `<span class="film-row" style="display:inline-block">${words}</span>`).join("<br>")}</p></div></div></div></div>`;
	// The recorder saw the list one key late three times.
	const late = ["r", "rec", "recip"], m = t.lists.length, n = t.lines.length, [empty, ...known] = t.states, w = empty.w;
	const top = n, finished = n + 1, title = n + 2, first = n + 3, rows = LIST.map((_, i) => n + 4 + i), blank = 1, waiting = 2;
	return {
		...t,
		// The sentence, on one line also in the narrow window; the finished callout; its raw title; its first line with the caret; and its lines without it.
		lines: [...t.lines, t.lines[0].replace('dir="ltr"', 'dir="ltr" style="white-space:nowrap"'), callout, quoted("[!recipe] ", "Recipe", false, true), quoted("", LIST[0], true), ...LIST.map((words) => quoted("", words, false))],
		lists: [...t.lists, ...late.map((typed) => listFor(t.lists[0].html, typed))],
		states: [
			{ k: "", l: [top, blank, blank, ...rows, blank], w },
			{ k: "<click>", l: [top, blank, waiting, ...rows, blank], w },
			...known.map((s, i) => { const at = late.indexOf("recipe".slice(0, i - 3)); return { ...s, l: [top, blank, s.l[2], ...rows, blank], p: i > 3 && at >= 0 ? m + at : s.p }; }),
			{ k: "<Enter>", l: [top, blank, title, first, ...rows.slice(1), blank], w },
			{ k: "<ArrowDown>", l: [top, blank, finished, waiting], w },
		],
		marks: { come: 1, open: 5, typed: 11, entered: 12, recipe: 13 },
	};
})();
const keys = rhythm(script, { cps: 13, seed: 6, hit: { come: COME, open: OPEN, typed: TYPED, entered: ENTER, recipe: LEAVE }, rest: { come: 0.28 } });

export const Recipe: React.FC<{ f: number }> = ({ f }) => {
	const state = stateAt(keys, f), done = f >= ENTER;

	// Closer with every letter, a little to the side for the recipe, and then right into its colour.
	const near = closing(f), back = ramp(f, ENTER, 70, ease.inOut), into = ramp(f, DIVE, 43, ease.in);
	const via = (open: number, list: number, card: number, coral: number) => lerp(lerp(lerp(open, list, near), card, back), coral, into);
	const cam = { x: via(180, 131, 134, 150), y: via(196, 239, 262, 275), zoom: Math.exp(via(Math.log(2.75), Math.log(6.2), Math.log(6.3), Math.log(20))) * (1 + 0.0136 * ramp(f, 0, DIVE, ease.linear)), rotate: HAIR };

	const flood = ramp(f, DIVE, 40, ease.inOut), shut = ramp(f, ENTER, 7, ease.in);
	const patches: Patch[] = [
		...FLAT,
		...morphing(script, keys, f),
		// From the last frame of its growing on it is always turned by a hair at least: standing straight, the browser would set it down on a whole pixel, and the hat would drop.
		...(f >= LEAVE + 23 ? [{ on: ".callout-icon", style: f >= HOP ? { transformOrigin: "50% 88%", transform: hat(f) } : { transform: "rotate(0.02deg)" } }] : []),
		{ on: ".inline-title, .workspace-leaf.mod-active .cm-content > .cm-line:first-child", style: { opacity: 1 - ramp(f, 34, 50, ease.inOut) } },
		{ on: ".HyperMD-quote", style: { "--blockquote-border-color": "rgba(136,105,241,.32)" } as React.CSSProperties },
		...(flood > 0 ? [{ on: ".callout", style: { backgroundColor: tint(CORAL, lerp(0.1, 1, flood)) } }, { on: ".callout-content", style: { opacity: 1 - flood } }] : []),
	];
	return (
		<Camera {...cam}>
			<At x={0} y={0}>
				<Window take={script} size={done ? CARD : SIZE} state={state} patches={patches} caret={(f >= TYPED && f < ENTER ? 1 : blink(f, keys[state])) * (1 - flood)} caretWidth={lerp(1.5, 1, near)} caretColor={film.accent} list={shut < 1 && { left: SHIFT, width: 900, transformOrigin: `${WORD.x - SHIFT}px ${WORD.y}px`, transform: shut ? `scale(${1 - shut})` : undefined }} />
			</At>
			{/* From close by there is only the note: its white runs on past the edges of the window. */}
			<At x={1} y={1}><div style={{ width: (done ? CARD : SIZE)[0] - 2, height: SIZE[1] - 2, borderRadius: 10, boxShadow: `0 0 0 900px rgba(255,255,255,${clamp((near - 0.15) / 0.85)})` }} /></At>
		</Camera>
	);
};
