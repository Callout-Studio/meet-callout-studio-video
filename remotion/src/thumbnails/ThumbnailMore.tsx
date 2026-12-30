import { Block, HeadingBar, P, Pill } from "../lib/Callout";
import { custom } from "../lib/cast";
import { Card, Poster, strong } from "./Thumbnail";

/** Eleven callouts, and most of them run off the frame. */
export const Around: React.FC = () => (
	<>
		{/* Left, from the top. */}
		<Card x={300} y={56} turn={-5} size={3.3} w={150} radius={6}><HeadingBar type={strong(custom.idea)} radius={6} fold="open" /></Card>
		<Card x={184} y={300} turn={4} size={4} radius={16}><Pill type={strong(custom.travel)} /></Card>
		<Card x={-52} y={566} turn={-4} size={3.1} w={200} radius={6}><HeadingBar type={strong(custom.project)} radius={6} fold="open" style={{ whiteSpace: "nowrap" }} /></Card>
		<Card x={250} y={968} turn={5} size={3.1} w={196} radius={6}><Block type={strong(custom.recipe)} radius={6}><P>Grandma’s apple pie.</P></Block></Card>

		{/* Along the upper and the lower edge. */}
		<Card x={766} y={33} turn={4} size={3.7} radius={16}><Pill type={strong(custom.decision)} /></Card>
		<Card x={1140} y={33} turn={-4} size={3.7} radius={16}><Pill type={strong(custom.budget)} /></Card>
		<Card x={906} y={1106} turn={-3} size={3.1} w={150} radius={6}><Block type={strong(custom.health)} radius={6}><P>Run on Sunday.</P></Block></Card>

		{/* Right, from the top. */}
		<Card x={1640} y={146} turn={5} size={3.1} w={196} radius={6}><Block type={strong(custom.deadline)} radius={6}><P>We launch on Friday.</P></Block></Card>
		<Card x={1726} y={748} turn={-4} size={3.7} radius={16}><Pill type={strong(custom.meeting)} /></Card>
		<Card x={1912} y={486} turn={5} size={3.1} w={170} radius={6}><HeadingBar type={strong(custom.question)} radius={6} fold="open" /></Card>
		<Card x={1650} y={982} turn={-5} size={3.3} w={190} radius={6}><HeadingBar type={strong(custom.win)} radius={6} fold="open" /></Card>
	</>
);
export const ThumbnailMore: React.FC = () => <Poster><Around /></Poster>;
