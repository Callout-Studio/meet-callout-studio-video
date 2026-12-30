/** S10. The voice-over, typed as a note: every callout takes shape when the caret moves on. */
export const options = { size: [900, 420], note: "Inbox/Ideas.md", text: "" };
export default async (rec) => {
	await rec.type("And it's "); rec.mark("start");
	await rec.type("[!idea]{built"); rec.mark("built-raw");
	await rec.press("ArrowRight"); await rec.type(" around "); rec.mark("built");
	await rec.type("the way "); await rec.type("[!win]{you"); rec.mark("you-raw");
	await rec.press("ArrowRight"); await rec.type(" "); rec.mark("you");
	await rec.type("[!project]{write"); rec.mark("write-raw");
	await rec.press("ArrowRight"); await rec.type("."); rec.mark("end");
};
