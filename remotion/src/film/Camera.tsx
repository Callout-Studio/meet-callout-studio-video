import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { dotsAt, FPS, HEIGHT, WIDTH } from "../timing";
import { film } from "../theme";

/** The film's frame at which the shot on screen begins. With it the page runs on over every cut. */
export const ShotStart = createContext(0);

/** The page every shot stands on: near-white, with fine dots that never stop drifting. */
export const Stage: React.FC<{ children?: ReactNode; color?: string; dots?: number; style?: CSSProperties }> = ({ children, color = film.bg, dots = 1, style }) => {
	const t = dotsAt(useCurrentFrame() + useContext(ShotStart)) / FPS;
	return (
		<div style={{ position: "absolute", inset: 0, overflow: "hidden", background: color, fontFamily: "Inter Variable", color: film.ink, ...style }}>
			{dots > 0 && (
				<div style={{ position: "absolute", inset: -60, opacity: dots, backgroundImage: "radial-gradient(circle, rgba(120,82,238,.13) 1.1px, transparent 1.7px)", backgroundSize: "44px 44px", backgroundPosition: `${(t * 9) % 44}px ${(t * 3.5) % 44}px`, WebkitMaskImage: "radial-gradient(75% 85% at 50% 50%, transparent 30%, #000 100%)" }} />
			)}
			{children}
		</div>
	);
};

export interface Shot { /** World point in the middle of the frame. */ x: number; y: number; zoom: number; rotate?: number }

/**
 * The camera. Everything inside is laid out in world pixels; the camera puts the
 * world point (x, y) in the middle of the frame at `zoom`. Text stays sharp at any zoom.
 */
export const Camera: React.FC<Shot & { children: ReactNode; style?: CSSProperties }> = ({ x, y, zoom, rotate = 0, children, style }) => (
	<div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transformOrigin: "0 0", transform: `translate(${WIDTH / 2}px, ${HEIGHT / 2}px) rotate(${rotate}deg) scale(${zoom}) translate(${-x}px, ${-y}px)`, ...style }}>
		{children}
	</div>
);

/** Put something at a world point. `anchor` says which part of it stands there: [0,0] top left, [.5,.5] middle. */
export const At: React.FC<{ x: number; y: number; scale?: number; rotate?: number; anchor?: [number, number]; opacity?: number; z?: number; children: ReactNode; style?: CSSProperties }> = ({ x, y, scale = 1, rotate = 0, anchor = [0, 0], opacity = 1, z, children, style }) => (
	<div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `rotate(${rotate}deg) scale(${scale})`, opacity, zIndex: z, ...style }}>
		<div style={{ transform: `translate(${-anchor[0] * 100}%, ${-anchor[1] * 100}%)`, width: "max-content" }}>{children}</div>
	</div>
);
