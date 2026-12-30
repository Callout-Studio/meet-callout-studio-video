import { FPS } from "../timing";
import { seeded } from "./motion";

/** What an editor looks like after one key press. */
export interface Key {
	/** When it was pressed, in frames on the take's own clock. */
	f: number;
	text: string;
	/** Where the caret stands, as an offset into `text`. */
	caret: number;
	/** The other end of a selection; equal to `caret` when nothing is selected. */
	anchor: number;
	/** False while someone is typing elsewhere: no caret, and nothing is shown raw. */
	focused: boolean;
	/** Characters this press added, for the way fresh letters appear. */
	added: number;
}

export interface Take {
	keys: Key[];
	/** Frame of the last press. */
	end: number;
}

/**
 * Records someone typing. Every method returns the typist, so a note reads as a script:
 *
 *   typist({ at: 20 }).type("Monday").enter().wait(0.4).type("Call the venue").take()
 *
 * Letters do not come at an even pace: a space, a capital and a full stop all
 * take a little longer, and every seed has its own rhythm.
 */
export class Typist {
	private keys: Key[] = [];
	private t: number;
	private now: Omit<Key, "f">;
	private readonly rand: () => number;

	constructor(private readonly options: { at?: number; cps?: number; seed?: number; text?: string; caret?: number; focused?: boolean } = {}) {
		this.t = options.at ?? 0;
		this.rand = seeded(options.seed ?? 1);
		const text = options.text ?? "", caret = options.caret ?? text.length;
		this.now = { text, caret, anchor: caret, focused: options.focused ?? true, added: 0 };
		// The state before the first press: it holds from the start of time.
		this.keys.push({ f: -Infinity, ...this.now });
	}

	private push(next: Partial<Omit<Key, "f">>, f = this.t) {
		this.now = { ...this.now, added: 0, ...next };
		this.keys.push({ f, ...this.now });
		return this;
	}

	/** Relative time each letter takes. */
	private weight(ch: string, before: string) {
		let w = 0.72 + this.rand() * 0.56;
		if (ch === before) w *= 0.8;
		if (ch === " ") w *= 0.9;
		if (/[A-Z]/.test(ch)) w *= 1.35;
		if (/[[\]{}|!#>*]/.test(ch)) w *= 1.15;
		if (/[.,?:]/.test(before)) w *= 1.9;
		else if (before === " ") w *= 1.15;
		return w;
	}

	private put(ch: string) {
		const { text, caret, anchor } = this.now;
		const from = Math.min(caret, anchor), to = Math.max(caret, anchor);
		const at = from + ch.length;
		this.push({ text: text.slice(0, from) + ch + text.slice(to), caret: at, anchor: at, focused: true, added: ch.length });
	}

	/** Type `s`. `cps` is letters per second; `within` fits the whole of it into that many frames. */
	type(s: string, { cps = this.options.cps ?? 15, within }: { cps?: number; within?: number } = {}) {
		const chars = [...s];
		const weights = chars.map((ch, i) => this.weight(ch, chars[i - 1] ?? ""));
		const total = weights.reduce((a, b) => a + b, 0);
		const unit = within !== undefined ? within / total : FPS / cps;
		chars.forEach((ch, i) => {
			this.t += weights[i] * unit;
			this.put(ch);
		});
		return this;
	}

	/** Enter, with whatever Obsidian puts on the next line by itself ("- [ ] ", "> "). */
	enter(prefix = "") {
		this.t += (FPS / (this.options.cps ?? 15)) * 1.6;
		this.put(`\n${prefix}`);
		return this;
	}

	/** Put in a whole piece at once: a paste, or an accepted suggestion. */
	insert(s: string) {
		this.put(s);
		return this;
	}

	/** Delete `n` letters behind the caret, one by one. */
	back(n: number, cps = 26) {
		for (let i = 0; i < n; i++) {
			this.t += FPS / cps;
			const { text, caret } = this.now;
			this.push({ text: text.slice(0, caret - 1) + text.slice(caret), caret: caret - 1, anchor: caret - 1 });
		}
		return this;
	}

	/** Rest for `s` seconds. */
	wait(s: number) {
		this.t += s * FPS;
		return this;
	}

	/** Rest until frame `f`; does nothing when it has already passed. */
	until(f: number) {
		this.t = Math.max(this.t, f);
		return this;
	}

	/** Click somewhere: an offset, or the end of the first match of a string. */
	click(where: number | string) {
		const at = typeof where === "number" ? where : this.now.text.indexOf(where) + where.length;
		return this.push({ caret: at, anchor: at, focused: true });
	}

	/** Select `s` (its first match). */
	select(s: string) {
		const from = this.now.text.indexOf(s);
		return this.push({ anchor: from, caret: from + s.length, focused: true });
	}

	/** Swap one piece of the text for another without moving the caret away from its end. */
	replace(from: string, to: string) {
		const i = this.now.text.indexOf(from);
		if (i < 0) throw new Error(`Nothing to replace: ${from}`);
		const text = this.now.text.slice(0, i) + to + this.now.text.slice(i + from.length);
		return this.push({ text, caret: i + to.length, anchor: i + to.length });
	}

	/** Leave this editor: the caret goes, and every callout shows. */
	blur() {
		return this.push({ focused: false });
	}

	/** The frame the next press would come at. */
	get time() {
		return this.t;
	}

	take(): Take {
		return { keys: this.keys, end: this.keys[this.keys.length - 1].f };
	}
}

export const typist = (options?: ConstructorParameters<typeof Typist>[0]) => new Typist(options);

/** A note that is simply there, with nobody typing in it. */
export const still = (text: string): Take => typist({ text, focused: false }).take();

/** Index of the last press at or before `frame`. */
export const keyAt = (take: Take, frame: number) => {
	let low = 0, high = take.keys.length - 1;
	while (low < high) {
		const mid = (low + high + 1) >> 1;
		if (take.keys[mid].f <= frame) low = mid;
		else high = mid - 1;
	}
	return low;
};

/** Text typed so far. */
export const textAt = (take: Take, frame: number) => take.keys[keyAt(take, frame)].text;

/** The frame at which `s` is first complete in the text, for things that react to it. */
export const whenTyped = (take: Take, s: string) => take.keys.find((k) => k.text.includes(s))?.f ?? Infinity;

/**
 * Whether the caret is lit. Like every editor, it stays lit while keys are
 * coming and starts to blink once they stop: half a second on, half a second off.
 */
export const caretLit = (frame: number, lastKey: number) => {
	const since = (frame - (Number.isFinite(lastKey) ? lastKey : 0)) / FPS;
	return ((since % 1.06) + 1.06) % 1.06 < 0.53;
};
