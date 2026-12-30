import type { CSSProperties, ReactNode } from "react";
import { Obsidian, type Patch, type Scene } from "../obsidian/Obsidian";
import { Typing, type TakeData } from "../obsidian/Take";

/** The three buttons of a Mac window. The app leaves room for them; macOS draws them. */
export const Lights: React.FC<{ x?: number; y?: number; style?: CSSProperties }> = ({ x = 20, y = 20, style }) => (
	<svg width={64} height={24} viewBox="0 0 64 24" style={{ position: "absolute", left: x - 7, top: y - 12, ...style }}>
		{["#ff5f57", "#febc2e", "#28c840"].map((c, i) => <circle key={c} cx={7 + i * 20} cy={12} r={6} fill={c} stroke="rgba(0,0,0,.12)" strokeWidth={0.5} />)}
	</svg>
);

export const windowShadow = (k = 1, dark = false) =>
	`0 0 0 ${0.75}px ${dark ? "rgba(255,255,255,.14)" : "rgba(31,27,46,.13)"}, 0 ${3 * k}px ${10 * k}px rgba(31,27,46,.05), 0 ${18 * k}px ${50 * k}px rgba(31,27,46,.10), 0 ${44 * k}px ${110 * k}px rgba(31,27,46,.10)`;

type Common = {
	/** Another size than it was taken in; the app lays itself out again. */
	size?: [number, number];
	radius?: number; lights?: boolean; shadow?: number; theme?: "light" | "dark";
	patches?: Patch[]; slots?: Record<string, ReactNode>; className?: string;
	style?: CSSProperties; children?: ReactNode;
};
type Props = Common & ({ scene: Scene; take?: undefined } | { take: TakeData; state: number | string; caret?: number; caretWidth?: number; caretColor?: string; list?: boolean | CSSProperties; scene?: undefined });

const resized = (scene: Scene, size?: [number, number]): Scene => (size ? { ...scene, w: size[0], h: size[1], view: size } : scene);

/** A whole Obsidian window: the real app, its Mac buttons, rounded corners and a soft shadow. In the app's own pixels; scale it with <At> or the camera. */
export const Window: React.FC<Props> = (props) => {
	const { size, radius = 11, lights = true, shadow = 1, theme = "light", patches, slots, className, style, children } = props;
	const scene = resized(props.take ? props.take.scene : props.scene!, size);
	const inner = { theme, patches, slots, className, children };
	return (
		<div style={{ position: "relative", width: scene.w, height: scene.h, borderRadius: radius, boxShadow: shadow ? windowShadow(shadow, theme === "dark") : undefined, ...style }}>
			<div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: radius, isolation: "isolate" }}>
				{props.take
					? <Typing {...inner} take={{ ...props.take, scene }} state={props.state} caret={props.caret} caretWidth={props.caretWidth} caretColor={props.caretColor} list={props.list} />
					: <Obsidian {...inner} scene={scene} />}
				{lights && <Lights />}
			</div>
		</div>
	);
};
