import { useMemo, type CSSProperties } from "react";
import { useCurrentFrame } from "remotion";
import { Stage } from "../film/Camera";
import { Badge } from "../film/Logo";
import { Mascot, type Act } from "../film/Mascot";
import { ease, lerp, press, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { film, FONT } from "../theme";
import { FPS, SHOTS } from "../timing";
import { ANIMATIONS } from "../vendor/mascot/mascotAnimations";
import { DeckLine, Room } from "./S18";

/**
 * S19. The desk closes until it is the badge, and the brush leaps straight into it from the side. A few frames after it has
 * landed the name rises under it in one soft wave, and it stays as large as it is. The brush laughs for a second, rocking, and turns into the plain icon. The slogan comes last, small and grey:
 * "Your callouts." in the middle, and then it makes room for "Your style.". Then everything rests.
 */
export const stills = { smile: 80, name: 60, end: 290 };

const START = SHOTS.S18.durationInFrames;
/** When the brush is in its badge, the name comes, the brush turns into the icon, and each sentence comes. */
const AT = { in: 47, name: 53, plain: 112, callouts: 164, style: 204 }, MORPH = 30;
/** It comes in from beyond the right edge of the frame. */
const OUT = { x: 2140, y: 760, size: 316 };
const PAPER = "linear-gradient(155deg,#ffffff,#efe9ff)", GREY = "#74717c";
const BOX = 272, HEAD = { x: 960, y: 366 }, NAME_Y = 666, SLOGAN_Y = 817;

const NAME: CSSProperties = { fontFamily: FONT, fontSize: 168, fontWeight: 750, letterSpacing: "-0.036em", fontVariationSettings: '"opsz" 32', lineHeight: 1.1, whiteSpace: "pre" };
const SMALL: CSSProperties = { fontFamily: FONT, fontSize: 60, fontWeight: 460, letterSpacing: "-0.012em", lineHeight: 1.1, whiteSpace: "pre" };
const widthsOf = (look: CSSProperties, texts: string[]) => {
	const el = document.createElement("span"); document.body.append(el);
	Object.assign(el.style, look, { position: "absolute", fontSize: `${look.fontSize}px` });
	const all = texts.map((text) => { el.textContent = text; return el.getBoundingClientRect().width; });
	el.remove(); return all;
};

/** Too little to see, and enough that the letters glide between the pixels and do not hop from one to the next. */
const HAIR = 0.04;

/** The name. It comes the way the slogan does, rising softly into its place, but as a quick wave: every letter less than a frame after the one before it, so that it never looks typed. */
const TITLE = "Callout Studio", WAVE = 0.7;
const Title: React.FC<{ f: number }> = ({ f }) => {
	// Each letter stands where it stands in the whole word, so the spaces between them are the font's own.
	const { lefts, wide } = useMemo(() => {
		const upTo = widthsOf(NAME, [...TITLE].map((_, n) => TITLE.slice(0, n + 1))), alone = widthsOf(NAME, [...TITLE]);
		return { lefts: upTo.map((w, n) => w - alone[n]), wide: upTo[upTo.length - 1] };
	}, []);
	return (
		<div style={{ ...NAME, position: "absolute", left: 960 - wide / 2, top: NAME_Y - 92.4, width: wide, height: 184.8, color: film.ink, transform: `rotate(${HAIR}deg)` }}>
			{[...TITLE].map((letter, n) => {
				const at = AT.name + n * WAVE;
				return <span key={n} style={{ position: "absolute", left: lefts[n], top: 0, opacity: ramp(f, at, 16, ease.soft), transform: `translateY(${64 * (1 - ramp(f, at, 34))}px)` }}>{letter}</span>;
			})}
		</div>
	);
};

/** The slogan. The first sentence comes in the middle, and moves aside for the second. */
const FIRST = "Your callouts.", SECOND = " Your style.";
const Slogan: React.FC<{ f: number }> = ({ f }) => {
	const [first, both] = useMemo(() => widthsOf(SMALL, [FIRST, FIRST + SECOND]), []), aside = ramp(f, AT.style - 6, 38, ease.camera);
	const sentence = (at: number, words: string) => <span style={{ display: "inline-block", opacity: ramp(f, at, 16, ease.soft), transform: `translateY(${26 * (1 - ramp(f, at, 30))}px)` }}>{words}</span>;
	return (
		<div style={{ ...SMALL, position: "absolute", left: 960, top: SLOGAN_Y - 33, color: GREY, transformOrigin: "0 0", transform: `translateX(${-lerp(first, both, aside) / 2}px) rotate(${HAIR}deg)` }}>
			{sentence(AT.callouts, FIRST)}{sentence(AT.style, SECOND)}
		</div>
	);
};

// ---- The brush -------------------------------------------------------------------------------------

/** The brush as a sticker: white behind its lines, so that it stands clear of whatever is under it. `edge` 0 leaves the lines alone, as they are in the badge. */
const OUTLINE = 5;
const Sticker: React.FC<{ size: number; acts: Act[]; clock: number; stroke: number; edge: number }> = ({ size, acts, clock, stroke, edge }) => (
	<div style={{ position: "relative", width: size, height: size, filter: edge > 0 ? `drop-shadow(0 ${size * 0.012}px ${size * 0.014}px rgba(31,27,46,${0.22 * edge})) drop-shadow(0 ${size * 0.05}px ${size * 0.08}px rgba(31,27,46,${0.24 * edge}))` : undefined }}>
		<style>{".sticker svg *{fill:#fff!important;stroke:#fff!important}"}</style>
		{edge > 0 && <div className="sticker" style={{ position: "absolute", inset: 0, opacity: edge }}><Mascot size={size} stroke={stroke + (2 * 24 * OUTLINE) / size} acts={acts} clock={clock} color="#fff" paint="#fff" /></div>}
		<div style={{ position: "absolute", inset: 0 }}><Mascot size={size} stroke={stroke} acts={acts} clock={clock} /></div>
	</div>
);
/** Happy eyes and an open laugh, rocking from side to side (the plugin's own "celebrate" throws confetti). Let go, it turns into the plain icon and stays that. */
Object.assign(ANIMATIONS, { cheer: {
	intro: [{ ms: 220, to: { eyes: "happy", mouth: "grin", fill: 1, rot: -3 }, ease: "outBack" }],
	body: [{ ms: 300, to: { rot: 6 } }],
	loop: [{ ms: 220, to: { rot: -8, y: -0.5 } }, { ms: 220, to: { rot: 6, y: 0 } }],
	exitMs: (MORPH * 1000) / FPS,
} });
const MOODS = [{ at: START + AT.in - 24, hold: "cheer" }, { at: START + AT.plain, release: true }] as unknown as Act[];

const Shot: React.FC = () => {
	const f = useCurrentFrame();

	// The desk closes until it is the badge.
	const close = ramp(f, 6, 42, ease.camera), tall = Math.exp(lerp(Math.log(1080), Math.log(BOX), close)), wide = tall * lerp(1920 / 1080, 1, ease.inOut(close)), mid = lerp(540, HEAD.y, close), badge = BOX * 0.0085;
	const clean = ramp(f, 18, 17, ease.inOut), corner = BOX * 0.272 * ease.inOut(close);
	const frame = { position: "absolute", left: 960 - wide / 2, top: mid - tall / 2, width: wide, height: tall, borderRadius: corner } as const;
	// The brush goes with it, into the badge.
	const hop = ramp(f, AT.in - 34, 34, ease.linear), way = ease.out(hop), bump = press(f, AT.in + 4, 0.11);
	const brush = { x: lerp(OUT.x, HEAD.x, way), y: lerp(OUT.y, HEAD.y, hop) - 1100 * hop * (1 - hop), size: lerp(OUT.size, BOX * 0.5966, way) + 96 * Math.sin(Math.PI * hop), turn: -24 * Math.sin(Math.PI * hop), edge: 1 - ramp(f, AT.in - 9, 9, ease.linear) };

	return (
		<Stage>
			{close < 1 ? (
				<>
					<div style={{ ...frame, boxShadow: `0 0 0 ${badge}px rgba(120,82,238,${0.26 * close}), 0 ${BOX * 0.05}px ${BOX * 0.13}px rgba(120,82,238,${0.12 * close}), 0 ${BOX * 0.16}px ${BOX * 0.42}px rgba(120,82,238,${0.2 * close})` }} />
					<div style={{ ...frame, overflow: "hidden", background: PAPER }}>
						{/* Once it is covered it goes: its dark parts would shine through on the edge of the badge. */}
						{clean < 1 && <div style={{ position: "absolute", left: wide / 2 - 960, top: tall / 2 - 540, width: 1920, height: 1080, transform: `scale(${tall / 1080})` }}>
							<Stage><div style={{ isolation: "isolate" }}><Room f={START + f} /></div><DeckLine f={START + f} /></Stage>
						</div>}
						<div style={{ position: "absolute", inset: 0, background: PAPER, clipPath: `circle(${74 * clean}% at 62% 58%)` }} />
					</div>
				</>
			) : (
				<div style={{ position: "absolute", left: HEAD.x - BOX / 2, top: HEAD.y - BOX / 2, transform: `scale(${2 - bump}, ${bump})`, transformOrigin: "50% 60%" }}><Badge size={BOX}><></></Badge></div>
			)}

			{f >= AT.name && <Title f={f} />}
			{f >= AT.callouts && <Slogan f={f} />}

			{/* On their way back into the line across the brush its eyes would get thicker than that line is in the badge. */}
			{f >= AT.plain && <style>{".film-brush svg > g > path:nth-child(4), .film-brush svg > g > path:nth-child(5) { stroke-width: 1.5 }"}</style>}
			<div style={{ position: "absolute", left: brush.x - brush.size / 2, top: brush.y - brush.size / 2, width: brush.size, height: brush.size, transformOrigin: "42% 92%", transform: `rotate(${brush.turn}deg) scale(${2 - bump}, ${bump})` }}>
				<Sticker size={brush.size} acts={MOODS} clock={START + f} stroke={lerp(1.5, 1.65, way)} edge={brush.edge} />
			</div>
		</Stage>
	);
};
export const S19: React.FC = () => <Ready><Shot /></Ready>;
