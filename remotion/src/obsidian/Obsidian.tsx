import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { continueRender, delayRender } from "remotion";
import "./obsidian.css";
import "./looks/now.css";
import "./looks/morning.css";
import "./looks/moved.css";
import "./looks/stock.css";

/** One state of the real app, taken by scripts/obsidian. */
export interface Scene {
	w: number; h: number; x: number; y: number;
	/** Size of the window it was taken in (vh and vw refer to it). */
	view: number[];
	cls: string; style: string; dir: string; html: string;
}

/** A change to some elements of a scene. Written per frame, undone before the next one. */
export interface Patch {
	/** CSS selector, inside the scene. */
	on: string;
	/** Which of the matches: one, several or (default) all. The callback forms get the match's index. */
	nth?: number | number[];
	style?: CSSProperties | ((i: number, el: HTMLElement) => CSSProperties | null);
	add?: string; remove?: string;
	text?: string | ((i: number) => string);
	html?: string;
	attrs?: Record<string, string>;
	/** Anything else. Return a function that takes it back. */
	run?: (el: HTMLElement, i: number) => void | (() => void);
}

const unitless = new Set(["opacity", "zIndex", "fontWeight", "lineHeight", "flex", "flexGrow", "flexShrink", "order", "scale", "zoom", "strokeWidth", "strokeOpacity", "fillOpacity", "strokeDashoffset"]);
const setStyle = (el: HTMLElement, style: CSSProperties) => {
	for (const [key, value] of Object.entries(style)) {
		if (value == null) continue;
		const text = typeof value === "number" && !unitless.has(key) ? `${value}px` : String(value);
		el.style.setProperty(key.startsWith("--") ? key : key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), text, "important");
	}
};

/** Apply the patches to a tree and return the way back. */
export const applyPatches = (host: HTMLElement, patches: Patch[]) => {
	const undo: (() => void)[] = [];
	for (const patch of patches) {
		const all = [...host.querySelectorAll<HTMLElement>(patch.on)];
		const wanted = patch.nth == null ? null : new Set([patch.nth].flat().map((n) => (n < 0 ? all.length + n : n)));
		all.forEach((el, i) => {
			if (wanted && !wanted.has(i)) return;
			if (patch.html != null || patch.text != null) {
				const kids = [...el.childNodes];
				if (patch.html != null) el.innerHTML = patch.html;
				else el.textContent = typeof patch.text === "function" ? patch.text(i) : patch.text!;
				undo.push(() => el.replaceChildren(...kids));
			}
			if (patch.style || patch.add || patch.remove || patch.attrs) {
				const before = { style: el.getAttribute("style"), cls: el.getAttribute("class"), attrs: Object.keys(patch.attrs ?? {}).map((k) => [k, el.getAttribute(k)] as const) };
				undo.push(() => {
					for (const [k, v] of [["style", before.style], ["class", before.cls], ...before.attrs] as const) if (v == null) el.removeAttribute(k); else el.setAttribute(k, v);
				});
				const style = typeof patch.style === "function" ? patch.style(i, el) : patch.style;
				if (style) setStyle(el, style);
				if (patch.add) el.classList.add(...patch.add.split(" "));
				if (patch.remove) el.classList.remove(...patch.remove.split(" "));
				for (const [k, v] of Object.entries(patch.attrs ?? {})) el.setAttribute(k, v);
			}
			const back = patch.run?.(el, i);
			if (back) undo.push(back);
		});
	}
	return () => { for (const back of undo.reverse()) back(); };
};

const restoreScroll = (host: HTMLElement) => {
	for (const el of host.querySelectorAll<HTMLElement>("[data-scroll-top], [data-scroll-left]")) {
		el.scrollTop = Number(el.dataset.scrollTop ?? 0);
		el.scrollLeft = Number(el.dataset.scrollLeft ?? 0);
	}
};

interface Props {
	scene: Scene;
	theme?: "light" | "dark";
	patches?: Patch[];
	/** React content placed inside elements of the scene, by selector. */
	slots?: Record<string, ReactNode>;
	/** Extra classes on Obsidian's body. */
	className?: string;
	/** Background of the body; "none" for a part that floats on the film's page. */
	background?: string;
	style?: CSSProperties;
	/** Drawn over the window, in its own coordinates (CSS pixels of the app). */
	children?: ReactNode;
}

/**
 * The real Obsidian, at the size of the window it was taken in. Scale it with a
 * parent; text and icons stay sharp at any size.
 */
export const Obsidian: React.FC<Props> = ({ scene, theme = "light", patches = [], slots, className = "", background, style, children }) => {
	const host = useRef<HTMLElement>(null);
	const [places, setPlaces] = useState<Record<string, Element | null>>({});
	const html = useMemo(() => ({ __html: scene.html }), [scene.html]);
	const part = scene.w !== scene.view[0] || scene.h !== scene.view[1];

	useLayoutEffect(() => {
		if (!host.current) return;
		restoreScroll(host.current);
		setPlaces(Object.fromEntries(Object.keys(slots ?? {}).map((s) => [s, host.current!.querySelector(s)])));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [scene.html, Object.keys(slots ?? {}).join("|")]);

	// Remotion takes the whole composition out of the page and puts it back while it starts,
	// which rolls every scrolled area back to its top. So they are set once more afterwards.
	const [hold] = useState(() => delayRender("scroll positions"));
	useEffect(() => {
		const again = () => { if (host.current) restoreScroll(host.current); };
		let id = requestAnimationFrame(() => { again(); id = requestAnimationFrame(() => { again(); continueRender(hold); }); });
		return () => { cancelAnimationFrame(id); continueRender(hold); };
	}, [hold, scene.html]);

	useLayoutEffect(() => (host.current && patches.length ? applyPatches(host.current, patches) : undefined));

	const cls = `${scene.cls.replace(/theme-(light|dark)/, `theme-${theme}`)} ${className}`;
	const vars = { "--ob-vw": `${scene.view[0] / 100}px`, "--ob-vh": `${scene.view[1] / 100}px`, colorScheme: theme } as CSSProperties;
	const bodyStyle = { ...cssText(scene.style), ...(background ? { background: background === "none" ? "transparent" : background } : part ? { background: "transparent" } : {}), ...(part ? { overflow: "visible", contain: "none" } : {}) } as CSSProperties;
	return (
		<ob-html class="ob-root" dir={scene.dir} style={{ width: scene.w, height: scene.h, ...vars, ...style }}>
			<ob-body ref={host} class={cls} style={bodyStyle} dangerouslySetInnerHTML={html} />
			{Object.entries(slots ?? {}).map(([s, node]) => (places[s] ? createPortal(node, places[s]!, s) : null))}
			{children}
		</ob-html>
	);
};

const cssText = (text: string) => Object.fromEntries(text.split(";").map((d) => d.split(/:(.*)/s)).filter(([k, v]) => k?.trim() && v).map(([k, v]) => [k!.trim().startsWith("--") ? k!.trim() : k!.trim().replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), v!.trim()]));

declare module "react" {
	namespace JSX {
		interface IntrinsicElements {
			"ob-html": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & { class?: string };
			"ob-body": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & { class?: string };
		}
	}
}
