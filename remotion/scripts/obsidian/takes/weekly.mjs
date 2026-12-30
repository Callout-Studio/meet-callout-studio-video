/** S01 and S18. The meeting, with the line that travels through the film. */
export const options = { size: [460, 420], note: "Meetings/Weekly sync.md", watch: [".status-bar"] };
export default async (rec) => {
	await rec.type("- Maya leads the new home page"); rec.mark("one");
	await rec.type("\nTesting starts on the 14th"); rec.mark("two");
	await rec.type("\nSend the deck by Friday"); rec.mark("deck");
	await rec.type("\nNoam is away next week"); rec.mark("end");
};
