import { ShotStart } from "../film/Camera";
import { SHOT_IDS, SHOTS, type ShotId } from "../timing";
import { S01 } from "./S01";
import { S02 } from "./S02";
import { S03 } from "./S03";
import { S04 } from "./S04";
import { S05 } from "./S05";
import { S06 } from "./S06";
import { S07 } from "./S07";
import { S08 } from "./S08";
import { S09 } from "./S09";
import { S10 } from "./S10";
import { S11 } from "./S11";
import { S12 } from "./S12";
import { S13 } from "./S13";
import { S14 } from "./S14";
import { S15 } from "./S15";
import { S16 } from "./S16";
import { S17 } from "./S17";
import { S18 } from "./S18";
import { S19 } from "./S19";

const PARTS: Record<ShotId, React.FC> = { S01, S02, S03, S04, S05, S06, S07, S08, S09, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19 };

/** Every shot, told where in the film it begins, so that the page runs on over the cuts. */
export const FILM = SHOT_IDS.map((id) => {
	const Part = PARTS[id];
	return { ...SHOTS[id], Shot: () => <ShotStart.Provider value={SHOTS[id].from}><Part /></ShotStart.Provider> };
});
