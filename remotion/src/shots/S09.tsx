import type { CSSProperties } from "react";
import { useCurrentFrame } from "remotion";
import { At, Camera, Stage } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { Picture } from "../film/Icons";
import { Window } from "../film/Window";
import { clamp, ease, lerp, pop, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { cut } from "../obsidian/cut";
import { scene, take } from "../obsidian/library";
import { morphing } from "../obsidian/morph";
import { Obsidian, type Patch } from "../obsidian/Obsidian";
import { blink, rhythm, stateAt, type TakeData } from "../obsidian/Take";
import { film, mix } from "../theme";
import { beat } from "../timing";
import { Gallery, LEAVE } from "./S08";

/**
 * S09. "Change the design once, and every callout follows. For just one, change the metadata."
 * While everything around it flies away, the violet tile of S08 opens into the corner of a callout, larger than the frame; its own
 * violet corner stays as a line on the edge. The hand drags the real slider and the corner goes
 * round, away from the dashed one it was. The camera falls back: it happened to every callout.
 * The middle one opens as text, gets one more word, and is pink. The ones above and below it
 * never move.
 */
export const stills = { corner: beat(2.75), pink: beat(5.95), one: beat(7.2) };

/** The note, a little narrower than usual, so that three whole callouts fill the frame. */
const PAGE: [number, number] = [1400, 900], WIDTH = 372, LEFT = (PAGE[0] - WIDTH) / 2, TOP = 154;
/** The take, but the open line is as high as its callout, so that nothing around it moves. */
const ROOM = 10.4, take_ = take("pink");
/** The list for "p" and "pin", which the take skipped, from its own rows and in the plugin's order (metadataSuggestions.ts): names that begin with the letters, then names that hold them, both A to Z, then the word as it is typed. */
const listFor = (words: string[], typed: string) => {
	const [all, some] = [take_.lists[0], take_.lists[1]].map((l) => new DOMParser().parseFromString(l.html, "text/html").querySelector(".suggestion")!);
	const rows = [...all.children].filter((row) => words.includes(row.textContent!)).sort((a, b) => words.indexOf(a.textContent!) - words.indexOf(b.textContent!));
	rows.forEach((row, i) => row.classList.toggle("is-selected", i === 0));
	const use = [...some.children].slice(-2);
	use[1].querySelector(".suggestion-title")!.textContent = `Use "${typed}"`;
	some.replaceChildren(...rows, ...use);
	return { ...take_.lists[1], html: some.parentElement!.outerHTML };
};
let made: TakeData | undefined;
const theTake = (): TakeData => (made ??= {
	...take_, lines: take_.lines.map((l) => l.replace('style="text-indent', `style="padding-block: ${ROOM}px; text-indent`)),
	lists: [...take_.lists, listFor(["pink", "plum", "purple", "grape"], "p"), listFor(["pink"], "pin")],
	states: take_.states.map((s, i) => (i === 3 ? { ...s, p: 3 } : i === 5 ? { ...s, p: 4 } : s)),
});
/** The tile S08 ends with, in the frame. At this zoom a callout's 4 px corner has the same radius. Then closer, and far. */
const TILE = { x: 1182, y: 328, size: 424, zoom: 21.2 }, CLOSE = { x: 440, y: 92, zoom: 42 }, FAR = 4.6;
/** The settings row, cut out of the app and made shorter. */
const ROW = { w: 420, h: 64, scale: 3, x: 574, y: 806 }, knob = (px: number) => ({ x: ROW.x + (313 + (px / 24) * 70) * ROW.scale, y: ROW.y + 32 * ROW.scale });
/** From here on the callout itself is seen: the camera is on its way back by then. */
const REAL = 139;
/** The bar beside the open line. */
const BAR = { "--blockquote-border-color": "rgba(136,105,241,.32)" } as CSSProperties;
/** The middle of the caret on the last line, and where S10 finds it: only the caret is left by then. */
const CARET = { x: LEFT, y: 372.4 }, NEXT = { x: 520, y: 540, zoom: 7 };

const Shot: React.FC = () => {
	const f = useCurrentFrame(), b = beat, t = theTake();
	const keys = rhythm(t, { at: b(4.3), cps: 9, seed: 5, hit: { raw: b(4.35), typed: b(5.7), pink: b(6.2) } }), state = stateAt(keys, f);
	const px = lerp(4, 24, ramp(f, b(1.25), b(1.05), ease.inOut));

	// One world, one camera, hung on the corner of the first callout: it is the tile's corner, then a giant one, then one of three. (Turned by a hair, nothing is rounded to whole pixels.)
	const open = ramp(f, 0, b(0.85), ease.camera), back = ramp(f, b(3.1), b(1.05), ease.camera), raw = ramp(f, keys[1], 14), leave = ramp(f, b(7.5), b(8) - 1 - b(7.5), ease.camera);
	// Close to the corner, and again in front of the pink one, the camera never quite stops.
	const far = FAR * (1 + 0.022 * ramp(f, b(6.3), b(1.7), ease.linear));
	const near = Math.exp(lerp(Math.log(TILE.zoom), Math.log(CLOSE.zoom), open)) * (1 + 0.03 * ramp(f, b(0.6), b(2.9), ease.linear)), zoom = Math.exp(lerp(lerp(Math.log(near), Math.log(far), back), Math.log(NEXT.zoom), leave));
	const corner = { x: lerp(lerp(TILE.x, CLOSE.x, open), 960 - (WIDTH / 2) * far, back), y: lerp(lerp(TILE.y, CLOSE.y, open), 540 - 420 * (far / FAR), back) };
	const cam = { x: lerp(LEFT + (960 - corner.x) / zoom, CARET.x + (960 - NEXT.x) / zoom, leave), y: lerp(TOP + (540 - corner.y) / zoom, CARET.y, leave), zoom, rotate: 0.01 };

	const box = { w: lerp(TILE.size, 2400, ramp(f, 1, b(0.7), ease.in)), h: lerp(TILE.size, 2400, ramp(f, 1, b(0.7), ease.in)) };
	// So close, the callout's pale colour is a little stronger, so that its edge can be seen.
	const strong = lerp(0.24, 0.11, clamp(back * 1.4));
	const patches: Patch[] = [
		{ on: ".markdown-source-view", style: { "--file-line-width": `${WIDTH}px`, "--callout-radius": `${px}px` } as CSSProperties },
		{ on: ".inline-title, .view-header, .workspace-tab-header-container, .status-bar", style: { visibility: "hidden" } },
		// The first callout is as high as the frame until the camera is far enough to see its end. So close, the film draws it itself.
		{ on: ".callout", nth: 0, style: { height: lerp(120, 44.8, clamp(back * 2.4)), ...(back < 1 ? { backgroundColor: `rgba(224,172,0,${strong})` } : {}), ...(f < REAL ? { visibility: "hidden" } : {}) } },
		// Close to the corner there is only the corner; its icon comes up as the camera falls back.
		...(f < b(5) ? [{ on: ".callout-icon svg", nth: 0, style: { transform: `scale(${pop(f, b(3.3), { damping: 13 })})` } }] : []),
		// The last line, with the caret, is held where the browser rounds it as it does in S10, in a 4K film too.
		{ on: ".cm-content > :last-child", style: { position: "relative", top: -0.3 } },
		{ on: ".cm-line.HyperMD-quote", style: BAR },
		// A click opens the middle one: its colour goes.
		...(raw < 1 ? [{ on: ".cm-line.HyperMD-quote", style: { backgroundColor: `rgba(224,172,0,${0.11 * (1 - raw)})`, borderRadius: px } }] : []),
		...morphing(t, keys, f),
		// The marks that go are a copy of their line: as high as the line was, so that the bar beside them does not get shorter.
		...(f >= keys[t.marks.pink] && f < keys[t.marks.pink] + 24 ? [{ on: ".cm-line[style*=max-content]", style: { ...BAR, paddingBlock: ROOM, marginTop: -ROOM } }] : []),
		// The open line is as high as its callout, so the pink only spreads to the right: the box itself gets wider, with its own round end, and nothing is cut off its edges. (Read as numbers: near the end they are written like 7e-06px.)
		{ on: ".callout", nth: 1, run: (el) => {
			const clip = el.style.getPropertyValue("clip-path"), set = (v: Record<string, string>) => { for (const k in v) el.style.setProperty(k, v[k], "important"); };
			if (clip) set({ "clip-path": "none", "margin-right": `${Math.max(0, parseFloat(clip.split(" ")[1]) || 0)}px`, "white-space": "nowrap" });
			return () => { if (clip) { set({ "clip-path": clip }); el.style.removeProperty("margin-right"); el.style.removeProperty("white-space"); } };
		} },
		// Out: the three fly up, one after another, and the caret stays.
		...(leave > 0 ? [{ on: ".callout", style: (i: number) => ({ transform: `translateY(${-150 * ramp(f, b(7.4) + i * 3, b(0.42), ease.in)}px)` }) }] : []),
	];
	const row = ramp(f, b(0.55), b(0.6)) - ramp(f, b(3), b(0.45), ease.in);
	// The page of the picture in the tile becomes the callout: the violet around it gets thin, and only its corner stays. Box, page and corner are one drawing with one outline, so that nothing lies beside anything.
	const picture = 1 - ramp(f, 1, b(0.36), ease.in), thin = ramp(f, 1, b(0.6), ease.inOut), rim = lerp(TILE.size * 0.15, 12, thin), edges = 1 - ramp(f, b(0.62), b(0.3), ease.linear), line = 1 - ramp(f, b(2.98), b(0.3), ease.linear);
	const round = px * zoom, old = 4 * zoom, ink = mix(film.accentButton, film.accent, thin);
	const shape = (inset: number, rad: number) => { const x = corner.x + inset, y = corner.y + inset, w = box.w - 2 * inset, h = box.h - 2 * inset; return `M${x + rad} ${y}H${x + w - rad}a${rad} ${rad} 0 0 1 ${rad} ${rad}V${y + h - rad}a${rad} ${rad} 0 0 1 ${-rad} ${rad}H${x + rad}a${rad} ${rad} 0 0 1 ${-rad} ${-rad}V${y + rad}a${rad} ${rad} 0 0 1 ${rad} ${-rad}Z`; };
	const outer = shape(0, round), inner = shape(rim, Math.max(0, round - rim * lerp(0.385, 1, thin)));
	// The finger holds the knob at its lower edge: the knob is seen.
	const at = { x: knob(px).x + 8, y: knob(px).y + 19 }, bar = { x: 1330, y: 548 };
	const hand = f < b(2.9) ? { x: lerp(1840, at.x, ramp(f, b(0.6), b(0.6))), y: lerp(1240, at.y, ramp(f, b(0.6), b(0.6))) }
		: { x: lerp(lerp(at.x, bar.x, ramp(f, b(3), b(1.1), ease.camera)), 1900, ramp(f, b(4.5), b(0.7), ease.camera)), y: lerp(lerp(at.y, bar.y, ramp(f, b(3), b(1.1), ease.camera)), 1240, ramp(f, b(4.5), b(0.7), ease.camera)) };
	const press = Math.max(ramp(f, b(1.15), 5) * (1 - ramp(f, b(2.9), 8)), ramp(f, keys[1] - 5, 5) * (1 - ramp(f, keys[1] + 3, 10)));
	return (
		<Stage>
			{f < 34 && (
				<div style={{ position: "absolute", inset: 0 }}>
					<Gallery at={LEAVE + f} bare />
				</div>
			)}
			<div style={{ position: "absolute", inset: 0, opacity: ramp(f, 18, 16, ease.linear) }}>
				<Camera {...cam}><Window take={t} size={PAGE} state={state} caret={state === 8 ? leave : state ? blink(f, keys[state]) : 0} caretColor={film.accent} caretWidth={1} radius={0} lights={false} shadow={0} list={{ left: LEFT - 100, top: 0.8 + ROOM }} patches={patches} /></Camera>
			</div>
			{open < 1 && <div style={{ position: "absolute", left: corner.x, top: corner.y, width: box.w, height: box.h, borderRadius: round, boxShadow: `0 26px 70px rgba(80,50,180,${0.34 * (1 - open)}), 0 4px 14px rgba(80,50,180,${0.22 * (1 - open)})` }} />}
			{f < REAL && (
				<svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
					<clipPath id="corner"><rect x={corner.x - 1} y={corner.y - 1} width={round + 1} height={round + 1} /></clipPath>
					<path d={outer} fill="#f8ebc2" />
					{thin < 1 && <path d={inner} fill={mix("#fffdf6", "#f8ebc2", ramp(f, 12, 12, ease.linear))} />}
					{edges > 0 && <path d={outer + inner} fillRule="evenodd" fill={ink} opacity={edges} />}
					<path d={outer + inner} fillRule="evenodd" fill={ink} opacity={line} clipPath="url(#corner)" />
					<path d={`M${corner.x} ${corner.y + round}V${corner.y + old}a${old} ${old} 0 0 1 ${old} ${-old}H${corner.x + round}`} fill="none" stroke={film.accent} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 14" opacity={0.6 * line * ramp(px, 5, 3, ease.linear)} />
				</svg>
			)}
			{picture > 0 && <div style={{ position: "absolute", left: corner.x, top: corner.y, width: box.w, height: box.h, display: "grid", placeItems: "center" }}><Picture i={0} size={TILE.size * 0.7} style={picture < 1 ? { transform: `scale(${picture})` } : undefined} /></div>}
			{row > 0 && (
				<At x={ROW.x} y={ROW.y + (1 - row) * 320} scale={ROW.scale}>
					<div style={{ width: ROW.w, height: ROW.h, borderRadius: 14, background: "#fafafa", boxShadow: "0 0 0 .5px rgba(31,27,46,.12), 0 8px 26px rgba(110,80,10,.15)" }}>
						<Obsidian scene={cut(scene("corner-24"), ".cs-style-slider-row", { w: ROW.w, h: ROW.h })} background="none" patches={[{ on: ".slider-value", text: `${Math.round(px)}px` }, { on: ".slider", attrs: { step: "any", value: String(px) }, style: { "--slider-fill-ratio": `${px / 24}`, "--slider-thumb-shadow": "0 0 0 .7px rgba(31,27,46,.2), 0 2px 6px rgba(31,27,46,.26)" } as CSSProperties }]} />
					</div>
				</At>
			)}
			{f < b(5.3) && <Cursor {...hand} kind="hand" size={128} press={press} />}
		</Stage>
	);
};
export const S09: React.FC = () => <Ready><Shot /></Ready>;
