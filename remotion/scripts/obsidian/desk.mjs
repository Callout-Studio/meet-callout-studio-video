/**
 * desk.mjs - the notes on the desk of S01 and S18.
 *
 * Every row is one thought: how it is typed at first (S01), and what it looks
 * like once its callout is there (S18). The film swaps them row by row.
 */
export const DESK = {
	monday: {
		file: "Daily/Monday.md", rows: [
			["Good morning. Coffee first.", "> [!coffee] Good morning. Coffee first."],
			["", ""],
			["- Call the printer about the posters", "- Call the printer about [!project]{the posters}"],
			["- Lunch with Dana at one", "- [!meeting]{Lunch with Dana} at one"],
			["- Read ten pages", "- [!reading]{Read ten pages}"],
		],
	},
	weekly: {
		file: "Meetings/Weekly sync.md", rows: [
			["- Maya leads the new home page", "- Maya leads [!project]{the new home page}"],
			["- Testing starts on the 14th", "- Testing starts on the 14th\n"],
			["- Send the deck by Friday", "> [!deadline] Send the deck by Friday"],
			["- Noam is away next week", "\n- Noam is [!travel]{away} next week"],
		],
	},
	ideas: {
		file: "Inbox/Ideas.md", rows: [
			["What if the map was the menu?", "> [!idea] What if the map was the menu?"],
			["", ""],
			["Paint the balcony blue.", "Paint [!garden]{the balcony} blue."],
			["", ""],
			["A podcast of first sentences.", "> [!music] A podcast of first sentences"],
		],
	},
	todo: {
		file: "To do.md", rows: [
			["- [x] Water the plants", "- [x] Water the plants"],
			["- [x] Pay the phone bill", "- [x] Pay the phone bill"],
			["- [ ] Book the dentist", "- [ ] [!health]{Book the dentist}"],
			["- [ ] Return the library books", "- [ ] [!reading]{Return the library books}"],
			["- [ ] Fix the bike", "- [ ] Fix the bike"],
			["- [ ] Buy a birthday card", "- [ ] [!win]{Buy a birthday card}"],
			["- [ ] Call the bank", "- [ ] [!budget]{Call the bank}"],
			["- [ ] Print the tickets", "- [ ] [!travel]{Print the tickets}"],
			["- [ ] New light for the hall", "- [ ] New light for the hall"],
			["- [ ] Thank Maya", "- [ ] [!win]{Thank Maya}"],
			["- [ ] Return the drill", "- [ ] Return the drill"],
			["- [ ] Sell the old desk", "- [ ] [!budget]{Sell the old desk}"],
			["- [ ] Ask Noam about May", "- [ ] [!meeting]{Ask Noam about May}"],
			["- [ ] Find the blue bag", "- [ ] Find the blue bag"],
			["- [ ] Back up the photos", "- [ ] [!deadline]{Back up the photos}"],
			["- [ ] Oil the door", "- [ ] [!mark]{Oil the door}"],
		],
	},
	lisbon: {
		file: "Travel/Lisbon.md", rows: [
			["Four days, one small suitcase.", "Four days, one small suitcase."],
			["", ""],
			["Flight at 07:40, gate 12", "> [!travel] Flight at 07:40, gate 12"],
			["", ""],
			["- Day 1: Alfama on foot", "- Day 1: Alfama on foot"],
			["- Day 2: the tile museum", "- Day 2: [!idea]{the tile museum}"],
			["- Day 3: the coast", "- Day 3: the coast"],
		],
	},
	bread: {
		file: "Recipes/Sunday bread.md", rows: [
			["Mix at night, shape in the morning.", "## [!recipe] Mix at night, shape in the morning"],
			["", ""],
			["500 g flour, 350 g water, 10 g salt.", "500 g flour, 350 g water, 10 g salt."],
			["", ""],
			["Keep the oven closed for 20 minutes!", "> [!mark] Keep the oven closed for 20 minutes!"],
		],
	},
	book: {
		file: "Reading/Book notes.md", rows: [
			["Chapter 4", "## [!reading] Chapter 4"],
			["A habit needs a place more than a time.", "A habit needs [!idea]{a place} more than a time."],
			["", ""],
			["Does it work in a small flat?", "> [!question] Does it work in a small flat?"],
		],
	},
};
export const plain = (key) => DESK[key].rows.map((r) => r[0]).join("\n");
export const special = (key) => DESK[key].rows.map((r) => r[1]).join("\n");
