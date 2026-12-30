import type { ReactNode } from "react";
import mark from "../data/obsidian-mark.json";
import { Stage } from "../film/Camera";
import { Badge, Name } from "../film/Logo";
import { Block, HeadingBar, P, Pill } from "../lib/Callout";
import { custom, type CalloutType } from "../lib/cast";
import { Ready } from "../lib/Ready";
import { FONT } from "../theme";

/**
 * The picture of the film on YouTube, in the light of the film: the name, one line with the logo of Obsidian, and real callouts in
 * their own colours, at the plugin's full intensity (30 %), so that they can still be told apart when the picture is as small as a
 * stamp. The lower right corner holds nothing that matters: YouTube writes the length of the film there. Five of them:
 *
 * `Thumbnail`      the name in the middle, six callouts at the edges
 * `ThumbnailMore`  the same with eleven, most of them cut by the frame (the one used on YouTube)
 * `ThumbnailIcon`  the eleven, and the logo of the plugin above the name, which stands in the very middle of the frame
 * `ThumbnailTop`   the name above, all callouts in rows below
 * `ThumbnailLeft`  the name on the left, all callouts on the right
 *
 *   node scripts/still.mjs ../media/thumbnails 1 Thumbnail ThumbnailMore ThumbnailIcon ThumbnailTop ThumbnailLeft
 */

/** Obsidian's logo, exactly as the app draws it. Its owners ask that it is never recoloured, tilted or changed. */
const Crystal: React.FC = () => <svg width="1.263em" height="1.263em" viewBox={mark.viewBox} style={{ flex: "none", margin: "0 .026em 0 .158em" }} dangerouslySetInnerHTML={{ __html: mark.svg }} />;

/** A callout as a card: `x`, `y` is its middle in the frame, `size` how many times larger than in the app. */
export const Card: React.FC<{ x: number; y: number; turn: number; size: number; w?: number; radius: number; children: ReactNode }> = ({ x, y, turn, size, w, radius, children }) => (
	<div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, transform: `rotate(${turn}deg) scale(${size})` }}>
		<div style={{ position: "absolute", width: w ?? "max-content", transform: "translate(-50%, -50%)", borderRadius: radius, background: "#fff", fontFamily: FONT, fontSize: 16, color: "#222", boxShadow: "0 1px 3px rgba(31,27,46,.05), 0 6px 18px rgba(31,27,46,.10)" }}>{children}</div>
	</div>
);
export const strong = (type: CalloutType): CalloutType => ({ ...type, intensity: 0.3 });

/** "for" stands a little higher than its line: beside the capital and the tall letters of Obsidian it looks too low. */
export const ForObsidian: React.FC<{ size: number }> = ({ size }) => (
	<div style={{ display: "flex", alignItems: "center", fontSize: size, fontWeight: 600, letterSpacing: "-.022em" }}><span style={{ position: "relative", top: "-.04em" }}>for</span><Crystal />Obsidian</div>
);

export const Sheet: React.FC<{ children: ReactNode }> = ({ children }) => <Ready><Stage>{children}</Stage></Ready>;

/** The name in the middle; the callouts around it are the children. With the logo above it the name keeps to the very middle of the frame, and the logo takes the room over it. */
export const Poster: React.FC<{ logo?: boolean; children: ReactNode }> = ({ logo = false, children }) => (
	<Sheet>
		{children}
		<div style={{ position: "absolute", left: 960, top: logo ? 540 : 484, transform: "translate(-50%, -50%)" }}><Name size={184} /></div>
		<div style={{ position: "absolute", left: 960, top: logo ? 712 : 656, transform: "translate(-50%, -50%)", whiteSpace: "nowrap" }}><ForObsidian size={76} /></div>
		{logo && <Badge size={212} style={{ position: "absolute", left: 960 - 106, top: 184 }} />}
	</Sheet>
);

/** A callout that lies in a row with others, in the app's own pixels. */
const Tile: React.FC<{ radius?: number; w?: number; children: ReactNode }> = ({ radius = 6, w, children }) => <div style={{ flex: "none", width: w, borderRadius: radius, background: "#fff", color: "#222", boxShadow: "0 1px 3px rgba(31,27,46,.05), 0 6px 18px rgba(31,27,46,.10)" }}>{children}</div>;
export const InLine: React.FC<{ type: CalloutType }> = ({ type }) => <Tile radius={16}><Pill type={strong(type)} style={{ display: "block", fontSize: 17 }} /></Tile>;
export const Heading: React.FC<{ type: CalloutType; w: number }> = ({ type, w }) => <Tile w={w}><HeadingBar type={strong(type)} radius={6} fold="open" style={{ whiteSpace: "nowrap" }} /></Tile>;
export const Box: React.FC<{ type: CalloutType; w: number; children: ReactNode }> = ({ type, w, children }) => <Tile w={w}><Block type={strong(type)} radius={6}><P>{children}</P></Block></Tile>;
/** Rows of callouts, `size` times larger than in the app. `x`, `y` is their upper left corner, and `from` moves a row, like bricks. */
export const Wall: React.FC<{ x: number; y: number; turn: number; size: number; gap: number; rows: { from: number; row: ReactNode }[] }> = ({ x, y, turn, size, gap, rows }) => (
	<div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `rotate(${turn}deg) scale(${size})`, fontFamily: FONT, fontSize: 16, display: "flex", flexDirection: "column", gap }}>
		{rows.map(({ from, row }, n) => <div key={n} style={{ display: "flex", alignItems: "flex-start", gap, marginLeft: from }}>{row}</div>)}
	</div>
);

export const Thumbnail: React.FC = () => (
	<Poster>
		<Card x={284} y={118} turn={-5} size={3.3} w={150} radius={6}><HeadingBar type={strong(custom.idea)} radius={6} fold="open" /></Card>
		<Card x={1584} y={166} turn={5} size={3.1} w={196} radius={6}><Block type={strong(custom.deadline)} radius={6}><P>We launch on Friday.</P></Block></Card>
		<Card x={190} y={610} turn={4} size={4} radius={16}><Pill type={strong(custom.travel)} /></Card>
		<Card x={1734} y={620} turn={-4} size={3.7} radius={16}><Pill type={strong(custom.meeting)} /></Card>
		<Card x={262} y={956} turn={5} size={3.1} w={196} radius={6}><Block type={strong(custom.recipe)} radius={6}><P>Grandma’s apple pie.</P></Block></Card>
		<Card x={1636} y={952} turn={-5} size={3.3} w={190} radius={6}><HeadingBar type={strong(custom.win)} radius={6} fold="open" /></Card>
	</Poster>
);
