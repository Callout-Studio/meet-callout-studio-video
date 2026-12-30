/**
 * All the timing of the film. To make a shot longer, change its frames here;
 * every later shot moves along, and nothing else has to be edited.
 */
export const FPS = 60;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/** Measured from the music of the film, "Plucky Party" (docs/voiceover/music-beats.json). The track itself is not in the repository. */
export const BPM = 86.1328125;
/** One beat, in seconds. The shots count their moments in beats of the music they were first made for. */
export const BEAT = 60 / BPM;

/** The first frames of S01, in which the mouse picks Untitled. They stand in front of a finished film: S01, S02 and the dots of the page count from their end, so nothing after them has changed. */
export const OPENING = 73;
/** S17 got this much longer after S18 and S19 were finished: the wall of languages stands longer. The dots of the page make up for it inside S17 (`dotsAt`), so nothing after it has changed. */
export const HELD = 23;
/** Length of each shot in frames, in the order they play. */
export const FRAMES = {
	S01: OPENING + 624, S02: 264, S03: 334, S04: 210, S05: 471, S06: 917, S07: 502, S08: 528, S09: 335, S10: 316,
	S11: 334, S12: 361, S13: 390, S14: 501, S15: 300, S16: 256, S17: 171 + HELD, S18: 331, S19: 300,
} as const;

export type ShotId = keyof typeof FRAMES;
export const SHOT_IDS = Object.keys(FRAMES) as ShotId[];

export interface ShotTime {
	id: ShotId;
	/** First frame of the shot in the whole film. */
	from: number;
	durationInFrames: number;
}

export const SHOTS: Record<ShotId, ShotTime> = (() => {
	let from = 0;
	const out = {} as Record<ShotId, ShotTime>;
	for (const id of SHOT_IDS) {
		out[id] = { id, from, durationInFrames: FRAMES[id] };
		from += FRAMES[id];
	}
	return out;
})();

export const TOTAL_FRAMES = SHOT_IDS.reduce((sum, id) => sum + SHOTS[id].durationInFrames, 0);

/** The clock of the page's dots at a frame of the film: it leaves out the opening, and in S17 it goes a little slower, by the frames that shot was held. */
export const dotsAt = (frame: number) => {
	const { from, durationInFrames } = SHOTS.S17;
	return frame - OPENING - HELD * Math.min(1, Math.max(0, (frame - from) / durationInFrames));
};

/** The frame of beat `n` inside a shot, counted from 0. Halves are fine: beat(2.5). */
export const beat = (n: number) => Math.round(n * BEAT * FPS);
/** Seconds to frames. */
export const sec = (s: number) => Math.round(s * FPS);
