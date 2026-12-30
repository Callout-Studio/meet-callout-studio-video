import { useLayoutEffect, useRef, useState } from "react";
import { useCurrentFrame } from "remotion";
import { Camera, Stage } from "../film/Camera";
import languages from "../data/languages.json";
import { clamp, ease, lerp, pop, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { colors, film, mix } from "../theme";

/**
 * S17. One word, larger than life: English. It comes from in front of the camera, huge and
 * transparent, while the site of S16 goes away behind it, and lands in the middle. Then the
 * camera goes back, and around it are all the other languages of the plugin, thirty-two in all,
 * each written in its own language and drawn like a callout in a sentence. The rows run on past both sides of the frame: there is no end to see. When all of them have been there for a moment they go, the outer
 * ones first, and the violet one in the middle closes into the caret S18 begins with.
 */
const AT = { back: 28, leave: 156, close: 165 }, SHUT = 27;
export const stills = { word: 20, wall: 118 };

/** English before the camera goes back: how wide its pill is in the frame. */
const NEAR = 1010;
/** What is left at the end: the caret S18 starts with. */
export const CARET = { x: 960, y: 540, w: 5.2, h: 104 };
/** English comes from in front of the camera: how much larger it is there, and how it lands. */
const HIGH = 5.5, LANDING = { damping: 14, stiffness: 88, mass: 1 };
/** How long before the cut it sets out. S16 draws these frames, with a negative `f`. */
export const EARLY = 19;

// ---- The wall ----------------------------------------------------------------------------------
/** Seven rows, all equally wide, English in the very middle. No two neighbours have the same colour. */
const ROWS = [
	"nb:blue nl:coral pl:plum el:sky",
	"vi:red es:teal ja:yellow sv:green th:orange",
	"ms:grape he:sky de:pink bg:blue",
	"pt:yellow hi:green en:purple zh:orange da:grape",
	"tr:plum ko:teal it:sky ru:coral fr:yellow",
	"uk:pink fi:green ar:grape id:teal",
	"fa:orange cs:indigo hu:yellow zh-tw:red ro:indigo",
].map((line) => line.split(" ").map((item) => { const [code, color] = item.split(":"); return { ...languages.find((l) => l.code === code)!, color: colors[color as keyof typeof colors] }; }));
const WORDS = ROWS.flat();
/** The size of the words, a pill's height and the air beside its word, the distance of the rows, and how wide all of them are. */
const SIZE = 66, H = 104, AIR = 38, PITCH = 130, WIDE = 1600;
const FONT = "Inter Variable, -apple-system, system-ui, sans-serif";
/** Scripts whose letters are small for their size are drawn a little larger, and what hangs too high in its pill comes down a little. */
const LARGER: Record<string, number> = { he: 1.08, ar: 1.08, fa: 1.08, hi: 1.08, th: 1.08 }, LOWER: Record<string, number> = { hi: 5, th: 6 };
const letters = (code: string) => ({ fontFamily: FONT, fontSize: SIZE * (LARGER[code] ?? 1), fontWeight: 600, whiteSpace: "nowrap" }) as const;

/** The middle and the width of every pill, measured from the middle of the wall. The gaps give a little, so that every row is exactly as wide as the others. */
const lay = (wide: (code: string) => number) => ROWS.flatMap((row, r) => {
	const spread = (part: typeof row, from: number, room: number, ends: number) => {
		const gap = (room - part.reduce((sum, l) => sum + wide(l.code), 0)) / (part.length - 1 + ends);
		let x = from;
		return part.map((l) => { const w = wide(l.code), at = { ...l, w, x: x + w / 2, y: (r - 3) * PITCH }; x += w + gap; return at; });
	};
	const middle = row.findIndex((l) => l.code === "en"), half = wide("en") / 2;
	if (middle < 0) return spread(row, -WIDE / 2, WIDE, 0);
	const left = spread(row.slice(0, middle), -WIDE / 2, WIDE / 2 - half, 1), right = row.slice(middle + 1);
	const gap = (WIDE / 2 - half - right.reduce((sum, l) => sum + wide(l.code), 0)) / right.length;
	return [...left, ...spread(right, half + gap, WIDE / 2 - half - gap, 0)];
});

/** Past both ends of a row come some of the others once more, until the frame is left behind. */
const EDGE = 1070;
const endless = (wide: (code: string) => number) => {
	const own = lay(wide), more = ROWS.flatMap((row, r) => {
		const y = (r - 3) * PITCH, line = own.filter((l) => l.y === y), gap = line[1].x - line[1].w / 2 - (line[0].x + line[0].w / 2);
		const others = WORDS.filter((w) => !row.includes(w) && w.code !== "en");
		return [-1, 1].flatMap((side) => {
			let last = line[side < 0 ? 0 : line.length - 1], x = Math.abs(last.x) + last.w / 2;
			const added: typeof own = [];
			for (let n = r * 5 + (side + 1) * 6; x < EDGE; n++) {
				const word = others[n % others.length];
				if (word.color === last.color) continue;
				const w = wide(word.code);
				last = { ...word, w, x: side * (x + gap + w / 2), y };
				x += gap + w;
				added.push(last);
			}
			return added;
		});
	});
	return [...own, ...more];
};

/** The words are measured in the page, once. */
const useWidths = () => {
	const ruler = useRef<HTMLDivElement>(null), [widths, setWidths] = useState<Record<string, number>>({});
	useLayoutEffect(() => {
		const box = ruler.current!, k = 1000 / box.getBoundingClientRect().width;
		setWidths(Object.fromEntries([...box.children].map((e, i) => [WORDS[i].code, e.getBoundingClientRect().width * k])));
	}, []);
	return {
		wide: (code: string) => 2 * Math.round((widths[code] ?? 180) / 2 + AIR),
		ruler: <div ref={ruler} style={{ position: "absolute", width: 1000, visibility: "hidden" }}>{WORDS.map((l) => <span key={l.code} dir={l.dir} lang={l.code} style={{ position: "absolute", ...letters(l.code) }}>{l.native}</span>)}</div>,
	};
};

// ---- English --------------------------------------------------------------------------------------
/** How far the camera has gone back. It never quite stops: the wall goes on very slowly. */
const back = (f: number) => ramp(f, AT.back, 46, ease.camera);
const zoomAt = (f: number, near: number) => Math.exp(lerp(Math.log(near), 0, back(f))) * (1 - 0.0348 * ramp(f, AT.back, 167, ease.linear));
const Caret: React.FC = () => <div style={{ position: "absolute", left: 0, top: 0, width: 1, height: CARET.h / CARET.w, borderRadius: 0.5, background: film.accent, transformOrigin: "0 0", transform: `translate(${CARET.x - CARET.w / 2}px, ${CARET.y - CARET.h / 2}px) scale(${CARET.w})` }} />;
/** The violet one, from high above the page, where it is huge and can be seen through, until it is closed. */
export const English: React.FC<{ f: number }> = ({ f }) => {
	const { wide, ruler } = useWidths(), high = 1 - pop(f, -EARLY, LANDING), close = ramp(f, AT.close, SHUT, ease.camera);
	const zoom = zoomAt(f, NEAR / wide("en")) * HIGH ** high, w = lerp(wide("en") * zoom, CARET.w, close), h = lerp(H * zoom, CARET.h, close), up = clamp(high);
	return (
		<div style={{ position: "absolute", inset: 0, opacity: ramp(f, -EARLY, 21, ease.inOut) }}>
			{ruler}
			{/* Its shadow draws in under it as it comes down. */}
			{up > 0.002 && <div style={{ position: "absolute", left: 961 - w / 2, top: 541 - h / 2, width: w - 2, height: h - 2, borderRadius: h / 2, boxShadow: `0 ${190 * up}px ${400 * up}px rgba(31,27,46,${0.32 * Math.min(1, 5 * up)})` }} />}
			<svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}><rect x={960 - w / 2} y={540 - h / 2} width={w} height={h} rx={Math.min(w, h) / 2} fill={film.accent} /></svg>
			<div style={{ position: "absolute", left: 960, top: 540, width: 0, height: 0, transform: `rotate(0.03deg) scale(${h / H})`, opacity: 1 - ramp(f, AT.close, 10, ease.soft) }}>
				<div lang="en" style={{ position: "absolute", width: 600, left: -300, top: -H / 2, lineHeight: `${H}px`, textAlign: "center", color: "#fff", ...letters("en") }}>English</div>
			</div>
		</div>
	);
};

const Wall: React.FC<{ f: number }> = ({ f }) => {
	const { wide, ruler } = useWidths(), zoom = zoomAt(f, NEAR / wide("en"));
	return (
		<>
			{ruler}
			<Camera x={0} y={0} zoom={zoom} rotate={0.03}>
				{endless(wide).map((l) => {
					// They land as English did, from in front of the camera. The nearest ones come first, and go last.
					const far = clamp(Math.hypot(l.x / 800, l.y / 390) / 1.2), at = AT.back + 1 + 20 * far;
					const high = 1 - pop(f, at, LANDING), go = ramp(f, AT.leave + 14 * (1 - far), 15, ease.in);
					return f >= at && go < 1 && (
						<div key={`${l.code} ${l.x}`} lang={l.code} dir={l.dir} style={{ position: "absolute", left: -l.w / 2, top: -H / 2, width: l.w, height: H, borderRadius: H / 2, background: mix(film.bg, l.color, 0.13), color: l.color, textAlign: "center", transform: `translate(${l.x * (1 + 0.5 * high)}px, ${l.y * (1 + 0.5 * high)}px) scale(${2.6 ** high * (1 - go)})`, opacity: ramp(f, at, 20, ease.inOut), ...letters(l.code), lineHeight: `${H + 2 * (LOWER[l.code] ?? 0)}px` }}>{l.native}</div>
					);
				})}
			</Camera>
		</>
	);
};

const Shot: React.FC = () => {
	const f = useCurrentFrame();
	return <Stage>{f > AT.back && f < AT.close + 16 && <Wall f={f} />}{f < AT.close + SHUT ? <English f={f} /> : <Caret />}</Stage>;
};
export const S17: React.FC = () => <Ready><Shot /></Ready>;
