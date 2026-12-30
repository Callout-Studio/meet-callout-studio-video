import { colors } from "../theme";

export interface CalloutType {
	/** What goes between [! and ]. */
	id: string;
	/** Its display name, shown when a callout has no title of its own. */
	label: string;
	/** Lucide icon name. */
	icon: string;
	color: string;
	/** A second colour makes the background a gradient (shot 9's Sunset). */
	to?: string;
	/** Strength of the background; the plugin's slider goes from 10 to 30 percent. */
	intensity?: number;
}

const make = (id: string, label: string, icon: string, color: string): CalloutType => ({ id, label, icon, color });

/** The callouts a person made with the plugin. Each keeps one look through the whole film. */
export const custom = {
	deadline: make("deadline", "Deadline", "flag", colors.red),
	decision: make("decision", "Decision", "gavel", colors.grape),
	idea: make("idea", "Idea", "lightbulb", colors.yellow),
	travel: make("travel", "Travel", "plane", colors.teal),
	meeting: make("meeting", "Meeting", "users", colors.sky),
	question: make("question", "Question", "circle-help", colors.orange),
	win: make("win", "Win", "party-popper", colors.green),
	reading: make("reading", "Reading", "book-open", colors.plum),
	mark: make("mark", "Mark", "highlighter", colors.yellow),
	project: make("project", "Project note", "folder-kanban", colors.purple),
	recipe: make("recipe", "Recipe", "chef-hat", colors.coral),
	health: make("health", "Health", "heart-pulse", colors.pink),
	budget: make("budget", "Budget", "wallet", colors.indigo),
	garden: make("garden", "Garden", "sprout", colors.green),
	music: make("music", "Playlist", "headphones", colors.plum),
	coffee: make("coffee", "Break", "coffee", colors.brown),
} satisfies Record<string, CalloutType>;

/** Obsidian's own thirteen: seven colours between them. */
export const builtin = {
	note: make("note", "Note", "pencil", colors.blue),
	abstract: make("abstract", "Abstract", "clipboard-list", colors.cyan),
	info: make("info", "Info", "info", colors.blue),
	todo: make("todo", "Todo", "check-circle-2", colors.blue),
	tip: make("tip", "Tip", "flame", colors.cyan),
	success: make("success", "Success", "check", colors.green),
	question: make("question", "Question", "help-circle", colors.orange),
	warning: make("warning", "Warning", "alert-triangle", colors.orange),
	failure: make("failure", "Failure", "x", colors.red),
	danger: make("danger", "Danger", "zap", colors.red),
	bug: make("bug", "Bug", "bug", colors.red),
	example: make("example", "Example", "list", colors.purple),
	quote: make("quote", "Quote", "quote", colors.gray),
} satisfies Record<string, CalloutType>;

export type Cast = Record<string, CalloutType>;
export const everyone: Cast = { ...builtin, ...custom };

/** What `[!id|pink]` looks like: the type, with any colour word after the bar on top. */
export const resolve = (cast: Cast, id: string, meta = ""): CalloutType => {
	const type = cast[id.trim().toLowerCase()] ?? { ...builtin.note, id, label: id.charAt(0).toUpperCase() + id.slice(1) };
	const word = meta.replace(/^\|/, "").split(/[ |]+/).find((w) => w in colors) as keyof typeof colors | undefined;
	return word ? { ...type, color: colors[word] } : type;
};
