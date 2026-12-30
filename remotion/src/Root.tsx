import { Composition } from "remotion";
import { Check } from "./Check";
import { Full } from "./Full";
import { FILM } from "./shots/all";
import { Thumbnail } from "./thumbnails/Thumbnail";
import { ThumbnailIcon } from "./thumbnails/ThumbnailIcon";
import { ThumbnailLeft } from "./thumbnails/ThumbnailLeft";
import { ThumbnailMore } from "./thumbnails/ThumbnailMore";
import { ThumbnailTop } from "./thumbnails/ThumbnailTop";
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./timing";

const frame = { width: WIDTH, height: HEIGHT, fps: FPS };

/** One composition for each shot, the film in one piece, and the contact sheet of the real windows. */
export const Root: React.FC = () => (
	<>
		<Composition id="Full" component={Full} {...frame} durationInFrames={TOTAL_FRAMES} />
		{FILM.map(({ id, Shot, durationInFrames }) => <Composition key={id} id={id} component={Shot} {...frame} durationInFrames={durationInFrames} />)}
		{Object.entries({ Thumbnail, ThumbnailMore, ThumbnailIcon, ThumbnailTop, ThumbnailLeft }).map(([id, Picture]) => <Composition key={id} id={id} component={Picture} {...frame} durationInFrames={1} />)}
		<Composition id="Check" component={Check} {...frame} durationInFrames={1} />
	</>
);
