import { Name } from "../film/Logo";
import { custom as c } from "../lib/cast";
import { Box, ForObsidian, Heading, InLine, Sheet, Wall } from "./Thumbnail";

/** The name above, and all callouts below it in three rows that run on past the frame: in a sentence, as headings, as blocks. */
export const ThumbnailTop: React.FC = () => (
	<Sheet>
		<div style={{ position: "absolute", left: 0, right: 0, top: 74, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
			<Name size={196} />
			<ForObsidian size={80} />
		</div>
		<Wall x={-90} y={544} turn={-3} size={3.3} gap={13} rows={[
			{ from: -22, row: <><InLine type={c.music} /><InLine type={c.travel} /><InLine type={c.question} /><InLine type={c.health} /><InLine type={c.budget} /><InLine type={c.garden} /><InLine type={c.coffee} /></> },
			{ from: -60, row: <><Heading type={c.project} w={208} /><Heading type={c.idea} w={150} /><Heading type={c.decision} w={186} /><Heading type={c.win} w={180} /></> },
			{ from: 3, row: <><Box type={c.deadline} w={198}>We launch on Friday.</Box><Box type={c.meeting} w={164}>Monday at ten.</Box><Box type={c.recipe} w={240}>Apple pie.</Box></> },
		]} />
	</Sheet>
);
