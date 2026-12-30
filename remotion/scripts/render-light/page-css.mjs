/** page-css.mjs - the page each scene is drawn on: the guide's own layout rules, plus the film's fonts, accent and widths. */

/** The film's purple, Obsidian's own light-theme `--color-purple` (#7852ee), as the vault's accent colour. */
export const ACCENT = { h: 255, s: 82, l: 63 };

export const pageCss = `
body { margin:0; padding:32px; overflow:hidden; background:var(--background-primary);
	--font-interface-theme:"Inter Variable"; --font-text-theme:"Inter Variable"; --font-monospace-theme:"JetBrains Mono Variable";
	--accent-h:${ACCENT.h}; --accent-s:${ACCENT.s}%; --accent-l:${ACCENT.l}%; }
* { scrollbar-width:none; }
*, *::before, *::after { animation:none!important; transition:none!important; caret-color:transparent!important; }
.modal-container { position:static; padding:0; height:auto; min-height:0; }
.modal-bg { display:none; }
.modal { position:relative; margin:0; max-height:none!important; }
.modal-content { min-height:0; }
.guide-note { box-sizing:border-box; height:auto; padding:20px; background:var(--background-primary); overflow:visible; }
.guide-note .markdown-rendered { padding:0; }
.guide-outline { width:220px; padding:14px; align-self:flex-start; background:var(--background-secondary); border-radius:8px; }
.guide-outline .tree-item-inner { min-height:24px; }
.guide-autocomplete { box-sizing:border-box; padding:20px; background:var(--background-primary); }
.guide-autocomplete .cm-editor { font-size:18px; background:transparent; }
.guide-autocomplete .cm-scroller { font-family:var(--font-text); }
.guide-autocomplete .cm-content { padding:12px 0; }
.guide-autocomplete .cm-line { padding:0; }
.guide-autocomplete .suggestion-container { position:static; width:390px; margin:8px 0 16px 24px; }
.guide-window-clip { display:flex; height:100%; overflow:hidden; background:var(--background-primary); }
.guide-window-note { flex:1 1 0; min-width:0; overflow:hidden; }
.guide-window-note-header { height:var(--header-height); border-bottom:var(--tab-outline-width) solid var(--tab-outline-color); }
.guide-window-text { padding-top:28px; }
.guide-window-line { height:9px; margin-bottom:13px; border-radius:0 5px 5px 0; background:var(--background-modifier-border); }
.guide-window-line.is-heading { height:15px; margin-bottom:22px; border-radius:0 8px 8px 0; }
.guide-window-line.is-last { margin-bottom:28px; }
.guide-window .workspace-split.mod-sidedock { flex:0 0 auto; width:340px; height:100%; border-inline-start:1px solid var(--divider-color); }
.guide-ribbon { position:relative; height:300px; }
.guide-ribbon .workspace-ribbon { flex:0 0 var(--ribbon-width); height:100%; padding-top:12px; background:var(--background-secondary); border-inline-end:1px solid var(--divider-color); }
.guide-ribbon .side-dock-actions { display:flex; flex-direction:column; align-items:center; gap:6px; }
.guide-ribbon .side-dock-ribbon-action.is-active { background:var(--background-modifier-hover); color:var(--text-accent); }
.guide-ribbon-tooltip { position:absolute; padding:6px 10px; border-radius:var(--radius-s); background:var(--background-modifier-message); color:var(--text-on-accent); font-size:var(--font-ui-smaller); }
.guide-ribbon .guide-window-text { padding-inline-start:40px; }
.prompt { position:static; max-height:none; margin:0; }
#guide-scene { box-sizing:border-box; margin:0!important; border:0!important; border-radius:0!important; box-shadow:none!important; }
`;

/** Give the scene the width a picture asks for (its natural width when none is given). */
export const widthCss = (width) => (width ? `#guide-scene { width:${width}px!important; min-width:0!important; max-width:none!important; }` : "");

/** The guide's inner spacing for settings pages, kept so rows line up as they do in Obsidian. */
export const settingsSpacing = `
.guide-settings-page .vertical-tab-content { padding-inline:20px; }
.guide-settings-page .vertical-tab-content:not(.setting-page) { padding-block:20px; }
.guide-settings-page .guide-first-box, .guide-settings-page .guide-first-box > .setting-item-heading { margin-top:0; padding-top:0; }
`;
