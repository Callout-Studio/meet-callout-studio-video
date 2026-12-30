import { Name } from "../film/Logo";
import { custom as c } from "../lib/cast";
import { Box, ForObsidian, Heading, InLine, Sheet, Wall } from "./Thumbnail";

/** The name on the left, in two lines and therefore the largest of all, and a board of callouts on the right, cut on three sides. */
export const ThumbnailLeft: React.FC = () => (
	<Sheet>
		<Wall x={968} y={6} turn={-5} size={3.1} gap={13} rows={[
			{ from: 40, row: <><Box type={c.meeting} w={150}>Monday at ten.</Box><Box type={c.music} w={150}>Rainy days.</Box></> },
			{ from: 12, row: <><Heading type={c.idea} w={150} /><Heading type={c.decision} w={186} /></> },
			{ from: 28, row: <><InLine type={c.travel} /><InLine type={c.question} /><InLine type={c.health} /></> },
			{ from: 8, row: <><Box type={c.deadline} w={196}>We launch on Friday.</Box><Box type={c.budget} w={150}>Half is left.</Box></> },
			{ from: 34, row: <><Heading type={c.win} w={140} /><Heading type={c.project} w={208} /></> },
			{ from: 14, row: <><Box type={c.recipe} w={196}>Grandma’s apple pie.</Box><Box type={c.garden} w={150}>Water it.</Box></> },
		]} />
		<div style={{ position: "absolute", left: 104, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 36 }}>
			<Name size={252} style={{ lineHeight: 0.98 }}>Callout<br />Studio</Name>
			<ForObsidian size={98} />
		</div>
	</Sheet>
);
