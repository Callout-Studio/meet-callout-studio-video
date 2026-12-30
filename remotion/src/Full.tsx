import { Sequence } from "remotion";
import { FILM } from "./shots/all";

/** The whole film in one piece, without sound. Lengths and order come from timing.ts. */
export const Full: React.FC = () => (
	<>
		{FILM.map(({ id, from, durationInFrames, Shot }) => <Sequence key={id} name={id} from={from} durationInFrames={durationInFrames}><Shot /></Sequence>)}
	</>
);
