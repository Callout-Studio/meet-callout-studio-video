import { useLayoutEffect, useRef } from "react";
import { getInputProps } from "remotion";
import { Ready } from "./lib/Ready";
import { scene, take } from "./obsidian/library";
import { Obsidian } from "./obsidian/Obsidian";
import { Typing } from "./obsidian/Take";

/** Where things are inside a scene or a take, in the app's own pixels (scripts/measure.mjs). */
const Boxes: React.FC = () => {
	const { name = "launch", state, on = [], look = "", size } = getInputProps() as { name?: string; state?: string; on?: string[]; look?: string; size?: [number, number] };
	const host = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const root = host.current!, zero = root.getBoundingClientRect();
		for (const selector of on) {
			const all = [...root.querySelectorAll(selector)];
			all.slice(0, 40).forEach((el, i) => {
				const r = el.getBoundingClientRect(), n = (v: number) => Math.round(v * 10) / 10;
				console.log(`BOX ${selector}  #${i}  x ${n(r.x - zero.x)}  y ${n(r.y - zero.y)}  w ${n(r.width)}  h ${n(r.height)}  ${JSON.stringify((el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 50))}`);
			});
			if (!all.length) console.log(`BOX ${selector}  nothing`);
		}
	});
	const s = state === undefined ? scene(name) : undefined, big = size && s ? { ...s, w: size[0], h: size[1], view: size } : s;
	return <div ref={host} style={{ position: "absolute", left: 0, top: 0 }}>{big ? <Obsidian scene={big} className={look} /> : <Typing take={take(name)} state={/^\d+$/.test(state!) ? Number(state) : state!} className={look} />}</div>;
};
export const Measure: React.FC = () => <Ready><Boxes /></Ready>;
