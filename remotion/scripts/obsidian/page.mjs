/**
 * page.mjs - what runs inside the film's Obsidian: copies of the live page.
 *
 *   film.snap(selector)   the whole window, or one part of it inside empty copies
 *                         of its ancestors, so the app's own rules still apply
 *   film.state(watch)     what the editor shows this very moment: its lines, the
 *                         selection, an open suggestion list, and the insides of
 *                         the elements in `watch`. The caret is written into the
 *                         text itself as <i class="film-caret">, so in the film it
 *                         always stands exactly between the right two letters
 *
 * What a plain copy of the DOM would lose is written into attributes: field
 * values, checked boxes, scroll positions.
 */
export const install = () => {
	const DROP = ["contenteditable", "spellcheck", "draggable", "autofocus", "autocorrect", "autocapitalize", "translate", "writingsuggestions"];
	const round = (n) => Math.round(n * 100) / 100;
	const box = (r) => [round(r.left), round(r.top), round(r.width), round(r.height)];
	const clean = (root) => {
		const copy = root.cloneNode(true);
		const live = [root, ...root.querySelectorAll("*")], twin = [copy, ...copy.querySelectorAll("*")];
		live.forEach((el, i) => {
			const c = twin[i];
			if (el instanceof HTMLInputElement) {
				if (el.type === "checkbox" || el.type === "radio") c.toggleAttribute("checked", el.checked);
				else c.setAttribute("value", el.value);
			} else if (el instanceof HTMLTextAreaElement) c.textContent = el.value;
			else if (el instanceof HTMLOptionElement) c.toggleAttribute("selected", el.selected);
			if (el.scrollTop) c.setAttribute("data-scroll-top", el.scrollTop);
			if (el.scrollLeft) c.setAttribute("data-scroll-left", el.scrollLeft);
			for (const a of DROP) c.removeAttribute(a);
		});
		for (const el of copy.querySelectorAll("script, style, link, meta, title, noscript, iframe")) el.remove();
		return copy;
	};
	const editor = () => app.workspace.activeEditor?.editor?.cm ?? null;
	/** A clean copy of `root` with the caret in it, when the caret stands at (node, offset) inside. */
	const withCaret = (root, node, offset) => {
		if (!node || !root.contains(node)) return clean(root);
		const path = [];
		for (let n = node; n !== root; n = n.parentNode) path.unshift([...n.parentNode.childNodes].indexOf(n));
		const copy = clean(root), i = document.createElement("i");
		i.className = "film-caret"; i.textContent = "\u2060";
		let at = copy;
		for (const n of path) at = at.childNodes[n];
		if (at.nodeType === 3) { const rest = at.splitText(Math.min(offset, at.length)); at.parentNode.insertBefore(i, rest); if (!rest.length) rest.remove(); if (!at.length) at.remove(); }
		else at.insertBefore(i, at.childNodes[offset] ?? null);
		return copy;
	};
	window.film = {
		clean,
		snap(selector = "body") {
			const root = document.querySelector(selector);
			if (!root) throw new Error(`nothing matches ${selector}`);
			const copy = clean(root), r = root.getBoundingClientRect(), whole = selector === "body";
			let html = copy.innerHTML;
			if (!whole) {
				copy.setAttribute("data-part", "");
				html = copy.outerHTML;
				for (let up = root.parentElement; up && up !== document.body; up = up.parentElement) {
					const shell = up.cloneNode(false);
					shell.setAttribute("data-shell", "");
					html = shell.outerHTML.replace(/<\/[^>]+>$/, "") + html + `</${shell.localName}>`;
				}
			}
			return {
				w: whole ? innerWidth : round(r.width), h: whole ? innerHeight : round(r.height),
				x: whole ? 0 : round(r.left), y: whole ? 0 : round(r.top), view: [innerWidth, innerHeight],
				cls: document.body.className, style: document.body.getAttribute("style") ?? "", dir: document.documentElement.dir || "ltr", html,
			};
		},
		state(watch = []) {
			const view = editor(), sel = document.getSelection();
			const title = document.activeElement?.closest?.(".inline-title");
			const field = document.activeElement instanceof HTMLInputElement ? document.activeElement : null;
			let at = null, caret = null, marks = [];
			const rects = () => (sel.rangeCount ? [...sel.getRangeAt(0).getClientRects()].filter((r) => r.width > 0.5).map(box) : []);
			if (title) { at = { node: sel.focusNode, offset: sel.focusOffset }; if (!sel.isCollapsed) marks = rects(); }
			else if (view?.hasFocus) {
				const main = view.state.selection.main;
				at = view.domAtPos(main.head, -1);
				if (!main.empty) marks = rects();
			} else if (field) {
				const cs = getComputedStyle(field), r = field.getBoundingClientRect(), pen = document.createElement("canvas").getContext("2d");
				pen.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; pen.letterSpacing = cs.letterSpacing;
				const h = parseFloat(cs.fontSize) * 1.21;
				caret = [round(r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft) + pen.measureText(field.value.slice(0, field.selectionEnd ?? field.value.length)).width - field.scrollLeft), round(r.top + (r.height - h) / 2), 0, round(h)];
			}
			const list = document.querySelector(".suggestion-container:not(.mod-global-search)") ?? document.querySelector(".suggestion-container");
			return {
				lines: view ? [...view.contentDOM.children].map((c) => withCaret(c, at?.node, at?.offset).outerHTML) : [],
				caret, marks,
				list: list ? { html: clean(list).outerHTML, box: box(list.getBoundingClientRect()) } : null,
				watch: Object.fromEntries(watch.map((s) => [s, (() => { const el = document.querySelector(s); return el ? withCaret(el, at?.node, at?.offset).innerHTML : null; })()])),
				text: view ? view.state.doc.toString() : "",
				head: view ? view.state.selection.main.head : 0,
			};
		},
	};
};
