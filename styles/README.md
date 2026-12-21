# Styles

Two stylesheets ship with the extension. Each has a single entry file:

| Entry file | Loaded by | Styles |
| --- | --- | --- |
| `panel.css` | `fuzzy.html` | The panel iframe: search, notes, bookmarks, settings |
| `content-script.css` | `manifest.json` (content script) | The floating frame and resize handles injected into web pages |

`panel.css` holds no rules of its own. It only `@import`s the files below.

```
styles/
├── panel.css               entry point for the panel (import order lives here)
├── content-script.css      injected into host pages
├── base/
│   ├── fonts.css           web font import (must stay the first import)
│   ├── variables.css       :root design tokens
│   ├── shared-sizes.css    --fc- sizes shared with content-script.css
│   ├── reset.css           global reset
│   └── utilities.css       .hidden and other helpers (imported last)
├── layout/                 the panel's fixed regions, top to bottom
│   ├── container.css       body shell, overlays, #results scroll area
│   ├── header.css          top bar, header buttons, responsive breakpoints
│   ├── search.css          search row, tag filter pills, "/" tag dropdown
│   └── footer.css          footer keyboard hints
├── components/             reusable pieces, not tied to one screen
│   ├── buttons.css         pill buttons, close button, .btn base
│   ├── switch.css          on/off toggle switch
│   ├── tooltip.css         hover tooltip (class="ff-tooltip" data-tooltip="…")
│   └── markdown.css        rendered note content
├── notes/                  the main notes list
│   ├── list.css            note rows, expand/collapse, drag, add-note form
│   ├── tags.css            tag badges and the add-tag popover
│   ├── actions.css         copy / edit / delete buttons and confirm-cancel
│   ├── edit-mode.css       .itemContainer.edit
│   └── delete-mode.css     multi-select delete mode and checkboxes
└── features/               other views and modes
    ├── settings.css        settings overlay
    ├── bookmarks.css       bookmark mode rows
    ├── tag-manager.css     project "Tags" manager popover
    └── minimal-mode.css    .minmal (Minimize UI switch / ctrl+m)
```

## Where does new CSS go?

- **A new color, size or shadow used in more than one place:** add a variable to `base/variables.css`. If `content-script.css` (the host page) needs it too, put it in `base/shared-sizes.css` with an `--fc-` prefix instead.
- **Something reused across screens** (a button style, badge or popover): add it to `components/`.
- **Something that belongs to one screen or mode:** add it to that file in `notes/` or `features/`.
- **A brand-new screen or mode:** create `features/<name>.css` and add an `@import` for it to `panel.css`.
- **A state of something that already exists** (`.edit`, `.selected`, `.active`): put it next to the base rule, or in the matching `*-mode.css` file.

## Import order matters

When two selectors are equally specific, the file imported later wins. The order in `panel.css` keeps these relationships:

- `components/buttons.css` comes before `notes/` and `features/`. `.trash-btn`, `.confirmTagEditBtn` and similar buttons also carry `.btn`, and they override its `border`.
- The mode files (`edit-mode`, `delete-mode`, `minimal-mode`) come after the rules they override.
- `base/utilities.css` comes last, so helpers like `.hidden` win.

When you add a file, put it in its group in `panel.css` rather than appending it at the end.

## Cleanup backlog

These were found while reorganizing. The split itself was kept pixel-identical, so none of them has been changed yet.

**Possible bugs**
- [ ] `notes/list.css` `.handle` uses `var(--color-text-tertiary)`, which is never defined, so the grip falls back to the inherited color. `--text-muted` is also used but never defined.
- [ ] `.edit-btn` is used for two different buttons: the note edit button (`notes/actions.css`) and the tag manager's `.icon-btn.edit-btn`. The note rule also styles the tag manager button. Rename one of them, e.g. `.note-edit-btn`.
- [ ] `.error-message` is defined twice in `features/tag-manager.css`, and the second rule silently overrides the first. Merge them.

**Dead code** (no match found in the HTML/JS. Double-check before deleting.)
- [ ] Classes: `.container`, `.ff-header`, `.ff-right`, `.ff-result-badge`, `.add-btn`, `.empty-msg`, `.input-tag`, `.inputInvalid`, `.item-edit-input`, `.item-add-key`, `.item-add-value`, `.confirmTagEditDeleteBtn`, `.drag-ghost-el`, `.is-dragging`.
- [ ] Variables: `--activeItemBorder`, `--color-bg-success`, `--color-border`, `--color-border-success`, `--match`, `--searchInputBorder`, `--shadow-md`, `--surface`, `--surface-2`.
- [ ] `--accent` is declared twice in `variables.css` and only the second value (`#1a1a1a`) is used.
- [ ] Many blocks of commented-out CSS, most of all in `layout/container.css`, `notes/list.css` and `features/minimal-mode.css`.

**Consistency**
- [ ] Move the repeated colors into variables: `#f4f1eb` (panel background, 11 uses), `#1a1a1a` (11), `#e2ddd6` (6).
- [ ] Fix typos that are baked into names: the class `minmal` (also used in `fuzzy/events.js`, `content_scripts/`) and the variable `--color-text-sucess-hover`.
- [ ] Naming is mixed: `ff-` kebab-case, camelCase (`itemContainer`, `confirmTagEditBtn`) and bare names (`.item`, `.content`). Pick one convention, e.g. `ff-` kebab-case, for new code.
- [ ] Indentation is mixed: `components/switch.css` and `components/markdown.css` use 4 spaces, the rest use 2.
- [ ] Consider bundling the IBM Plex Mono / Cabinet Grotesk fonts locally instead of importing them from Google Fonts. That would make them work offline and stop the panel from requesting fonts from Google on every page.
