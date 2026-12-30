import type { CSSProperties } from "react";
import { useCurrentFrame } from "remotion";
import { Stage } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import lucide from "../data/lucide.json";
import { Icon } from "../lib/Icon";
import { drift, ease, lerp, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import type { Patch } from "../obsidian/Obsidian";
import { film, mix } from "../theme";
import { SHOTS } from "../timing";
import { PAGE, Sheet } from "./S15";
import { EARLY, English } from "./S17";

/**
 * S16. The note is nailed to the frame, in the window of S15, and only what is around it changes.
 * Obsidian's own bar becomes the bar of a browser: the tab turns its label over to Quartz, two
 * more tabs slide out from behind it, and the path under them closes into the address. A site
 * grows around the note, and the hand opens the other two: three sites, the very same callouts.
 * Then the whole site goes away from the camera, down to nothing in the middle of the frame, and
 * in the same movement the word of S17 comes in from in front of it, huge and transparent.
 */
const AT = { turn: 8, second: 100, third: 158 };
export const stills = { turning: 30, quartz: 90, publish: 140, garden: 205 };
/** The site sets out, how long it goes, and how small it is when it is gone. */
const AWAY = { at: 221, length: 37, to: 0.06 };

// ---- The three sites, in the order they are said ------------------------------------------------
const QUIET = "#6d6780", LINE = ".5px solid rgba(31,27,46,.13)", SERIF = "Georgia, serif", TYPED = "JetBrains Mono";
const HEADINGS = ["Spring launch", "Dates", "What we decided", "Ideas to try", "Costs"];
const SITES = [
	{ name: "Quartz", icon: "gem", url: "quartz.example.com", at: AT.turn + 22, page: "#faf6ea", head: "#f3ecd9", ink: film.ink as string, font: { fontWeight: 700, letterSpacing: "-.02em", fontSize: 19 }, side: {}, list: "On this page", items: HEADINGS },
	{ name: "Obsidian Publish", icon: "send", url: "publish.example.com", at: AT.second, page: "#ffffff", head: "#ffffff", ink: film.ink as string, font: { fontFamily: SERIF, fontStyle: "italic", fontSize: 22 }, side: { fontFamily: SERIF, fontSize: 16 }, list: "In this note", items: HEADINGS },
	{ name: "Digital Garden", icon: "sprout", url: "garden.example.com", at: AT.third, page: "#edf5e8", head: "#27472f", ink: "#ffffff", font: { fontFamily: TYPED, fontWeight: 600, fontSize: 17 }, side: { fontFamily: TYPED, fontSize: 15 }, list: "Linked notes", items: ["Press list", "Print costs", "Reader quotes"] },
];
const PAGES = ["Launch plan", "Weekly sync", "Design review", "Website refresh", "Team offsite"];
/** Where the site begins under the browser's bar, how high its header is, and how wide the columns beside the note are. */
const SITE = 78, HEAD = 50, SIDE = 172;

const Column: React.FC<{ site: (typeof SITES)[number]; right?: boolean; away: number }> = ({ site, right, away }) => (
	<div style={{ position: "absolute", top: SITE + HEAD, height: PAGE.h - SITE - HEAD, width: SIDE, [right ? "right" : "left"]: 0, transform: `translateX(${(right ? 1 : -1) * SIDE * away}px)`, boxSizing: "border-box", padding: "22px 0 0 24px", background: site.page, color: QUIET, lineHeight: "31px", whiteSpace: "nowrap", ...site.side }}>
		<div style={{ fontWeight: 600, color: film.ink }}>{right ? site.list : "Projects"}</div>
		{(right ? site.items : PAGES).map((t) => <div key={t} style={t === (right ? "Dates" : "Launch plan") ? { color: film.ink } : undefined}>{t}</div>)}
	</div>
);
/** A site around the note: its header comes down from under the browser's bar, and its columns come in from the sides. The paper of the note stays white, so the callouts keep their very colours. */
const Site: React.FC<{ site: (typeof SITES)[number]; f: number }> = ({ site, f }) => {
	const down = ramp(f, site.at, 26, ease.camera), side = 1 - ramp(f, site.at + 4, 28, ease.camera);
	return (
		<>
			<Column site={site} away={side} />
			<Column site={site} away={side} right />
			<div style={{ position: "absolute", left: 0, right: 0, top: SITE, height: HEAD, overflow: "hidden" }}>
				<div style={{ height: HEAD, boxSizing: "border-box", transform: `translateY(${-HEAD * (1 - down)}px)`, background: site.head, color: site.ink, borderBottom: LINE, display: "flex", alignItems: "center", padding: "0 32px 0 24px" }}>
					<span style={site.font}>My notes</span>
					<span style={{ marginLeft: "auto", display: "flex", gap: 26 }}>{["Projects", "Reading", "Recipes", "Travel"].map((t, i) => <span key={t} style={{ opacity: i ? 0.62 : 1 }}>{t}</span>)}</span>
				</div>
			</div>
		</>
	);
};

// ---- Obsidian's bar, which becomes the browser's ---------------------------------------------------
/** A tab is as wide as the app made it, the next one stands STEP further, and the first one moves up to the lights. */
const TAB = 200, STEP = 206, UP = -32;
const ROLL = 26;
/** The path under the tabs with the air around it: how wide it is, and how wide the field of the address becomes, which stands a little further in. */
const FIELD = { path: 159, w: 783, in: 34 };
const svg = (name: string, size: number, color: string) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${(lucide as Record<string, string>)[name]}</svg>`;
const row = (y: number, inside: string) => `<span style="position:absolute;inset:0;display:flex;align-items:center;font-size:15px;white-space:nowrap;transform:translateY(${y}px)">${inside}</span>`;

const becoming = (f: number): Patch[] => {
	const T = AT.turn, go = (from: number, length: number) => ramp(f, T + from, length, ease.camera);
	const label = go(0, 24), dealt = [0, STEP * go(8, 34), 2 * STEP * go(14, 40)], up = UP * go(2, 34), wide = go(4, 32), web = go(0, 30);
	const lit = SITES.map((s, i) => (i ? ramp(f, s.at, 6, ease.soft) : 1) * (i < 2 ? 1 - ramp(f, SITES[i + 1].at, 6, ease.soft) : 1));
	const leave = (length: number): CSSProperties => ({ opacity: 1 - ramp(f, T, length, ease.soft), transform: `scale(${1 - 0.5 * ramp(f, T, length, ease.in)})` });
	const tabs = ".mod-root .workspace-tab-header.is-active";
	return [
		{ on: ".workspace-tab-header-container", style: { backgroundColor: mix("#f6f6f6", "#e9e6f2", web) } },
		{ on: ".mod-root .workspace-tab-header-container-inner", style: { overflow: "visible", transform: `translateX(${up}px)` } },
		// Two more of the app's own tab. They lie behind the first one, and are dealt from there.
		{ on: tabs, run: (tab) => { const more = [1, 2].map(() => tab.cloneNode(true) as Element); tab.after(...more); return () => more.forEach((t) => t.remove()); } },
		{ on: tabs, style: (i) => ({ ...(i ? { position: "absolute", width: TAB, height: 34, maxWidth: "none", transform: `translateX(${dealt[i]}px)` } : {}), zIndex: lit[i] > 0.5 ? 5 : 3 - i, "--tab-background-active": mix("#f4f2f9", "#ffffff", lit[i]), "--tab-curve": `${10 * lit[i]}px` } as CSSProperties) },
		{ on: `${tabs} .workspace-tab-header-inner-title`, style: { position: "relative", overflow: "visible" } },
		{ on: `${tabs} .workspace-tab-header-inner-title`, run: (title, i) => {
			const was = title.innerHTML, ink = mix(QUIET, film.ink, lit[i]);
			title.innerHTML = `<span style="display:inline-block;transform:translateY(${-ROLL * label}px)">${i ? "" : was}</span>${row(i ? 0 : ROLL * (1 - label), `${svg(SITES[i].icon, 16, ink)}<span style="margin-left:8px;color:${ink}">${SITES[i].name}</span>`)}`;
			return () => { title.innerHTML = was; };
		} },
		{ on: `${tabs} .workspace-tab-header-inner-close-button`, style: (i) => ({ opacity: lit[i] }) },
		{ on: ".mod-root .workspace-tab-header-new-tab", style: { transform: `translateX(${up + Math.max(...dealt)}px)` } },
		{ on: ".sidebar-toggle-button", style: leave(14) },
		{ on: ".mod-root .view-action", style: (i) => (i === 2 ? null : leave(12)) },
		// The path under the tabs gets a ground, which runs to the right and is the field of the address.
		{ on: ".mod-root .view-header-title-container", style: { margin: "0 -20px 0 -6px", paddingLeft: 6, backgroundColor: mix("#ffffff", "#f3f1f8", ramp(f, T, 10, ease.soft)), clipPath: `inset(4.5px ${FIELD.w - lerp(FIELD.path, FIELD.w, wide)}px 4.5px ${FIELD.in * wide}px round 14px)` } },
		{ on: ".mod-root :is(.view-header-title-parent, .view-header-title)", style: { transform: `translateY(${-ROLL * 1.2 * go(4, 22)}px)` } },
		{ on: ".mod-root .view-header-title-container", run: (field) => {
			const lines = SITES.map((s, i) => { const y = ROLL * 1.2 * (1 - ramp(f, i ? s.at : T + 10, 24, ease.camera) - (i < 2 ? ramp(f, SITES[i + 1].at, 24, ease.camera) : 0)); return row(y, `<span style="margin:0 7px 0 ${FIELD.in + 13}px;display:flex">${svg("lock", 13, QUIET)}</span><span style="color:${film.ink}">${s.url}</span><span style="color:${QUIET}">/launch-plan</span>`); });
			const box = document.createElement("div");
			box.innerHTML = lines.join(""); field.append(box);
			return () => box.remove();
		} },
		{ on: ".cs-fold-arrow", style: { opacity: 1 - ramp(f, T + 4, 16, ease.soft) } },
		{ on: ".status-bar", style: { transform: `translateY(${-294 + 34 * ramp(f, T + 4, 20, ease.in)}px)` } },
	];
};

const Shot: React.FC = () => {
	const f = useCurrentFrame(), patches = f > AT.turn ? becoming(f) : [];
	const again = ramp(f, AT.turn + 18, 24, ease.camera), away = ramp(f, AWAY.at, AWAY.length, ease.inOut), word = f - SHOTS.S16.durationInFrames;

	// One hand: it opens the other two sites when they are said.
	const tab = (i: number) => ({ x: 960 + (124 + UP + STEP * i + 168 - PAGE.w / 2) * PAGE.zoom, y: 540 + (29 - PAGE.h / 2) * PAGE.zoom });
	const stops = [{ x: 1560, y: 1200 }, tab(1), tab(2), { x: 1640, y: 1220 }];
	const moves = [ramp(f, AT.second - 44, 40, ease.camera), ramp(f, AT.third - 44, 40, ease.camera), ramp(f, AT.third + 16, 40, ease.camera)];
	const hand = moves.reduce((p, t, i) => ({ x: lerp(p.x, stops[i + 1].x, t), y: lerp(p.y, stops[i + 1].y, t) }), stops[0]), clicked = (n: number) => ramp(f, n - 5, 5) * (1 - ramp(f, n + 3, 12));

	return (
		<Stage>
			<div style={{ position: "absolute", inset: 0, transform: `scale(${AWAY.to ** away})`, opacity: 1 - ramp(away, 0.76, 0.22, ease.linear) }}>
				<Sheet look="first" home={1} patches={patches}>
					{f > AT.turn && (
						<div style={{ position: "absolute", left: 0, top: 0, width: PAGE.w, height: PAGE.h, fontFamily: "Inter Variable", fontSize: 15, color: film.ink }}>
							{SITES.map((s, i) => f > s.at && !(i < 2 && f > SITES[i + 1].at + 32) && <Site key={s.name} site={s} f={f} />)}
							<div style={{ position: "absolute", left: 0, right: 0, top: SITE, borderTop: LINE, opacity: ramp(f, SITES[0].at, 10, ease.soft) }} />
							<Icon name="rotate-cw" size={16} color={QUIET} stroke={1.9} style={{ position: "absolute", left: 74, top: 50.4, opacity: again, transform: `rotate(${-200 * (1 - again)}deg) scale(${0.4 + 0.6 * again})` }} />
						</div>
					)}
				</Sheet>
			</div>
			{word >= -EARLY && <English f={word} />}
			{moves[0] > 0 && moves[2] < 1 && <Cursor x={hand.x + drift(f, 3, 3.1)} y={hand.y + drift(f, 4, 2.3, 0.3)} press={Math.max(clicked(AT.second), clicked(AT.third))} kind="hand" size={100} />}
		</Stage>
	);
};
export const S16: React.FC = () => <Ready><Shot /></Ready>;
