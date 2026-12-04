---
title: Themes and layout
description: Colors, fonts, radius, dark mode and your own CSS, and where the menu sits and forms open.
---

# Themes and layout

A theme decides how the panel looks: its colors in light and dark mode, its corners, its font and its spacing. A
layout decides how pages are arranged: the menu at the side or on top, wide or narrow pages, and forms in a dialog,
a drawer or on pages of their own. Both are optional, and every part of them is too.

```go
Theme:  larakit.Theme{Preset: "ocean", Tokens: map[string]string{"primary": "#7c3aed"}},
Layout: larakit.Layout{Nav: "top", Form: "drawer", Groups: "collapsible"},
```

```rust
.theme(Theme {
    preset: "ocean".into(),
    tokens: Tokens::from([("primary".into(), "#7c3aed".into())]),
    ..Default::default()
})
.layout(Layout {
    nav: "top".into(),
    form: "drawer".into(),
    groups: "collapsible".into(),
    ..Default::default()
})
```

In Rust, `Theme` and `Layout` are structs with public fields and a `Default`, and `Tokens` is a
`BTreeMap<String, String>`.

## The theme

| Go | Rust | What it does |
|---|---|---|
| `Preset` | `preset` | The starting look. The default is `ink` |
| `Mode` | `mode` | `system` (the default), `light` or `dark` |
| `Tokens` | `tokens` | Override the preset in both modes |
| `Light` | `light` | Override the preset and `Tokens` in light mode |
| `Dark` | `dark` | Override the preset and `Tokens` in dark mode |
| `Stylesheets` | `stylesheets` | Your own CSS files, loaded after Larakit's |

An unknown preset, mode or token name stops the application, so a typo shows at once.

### Presets

There are eight presets. Each one has a light and a dark version.

| Preset | Look |
|---|---|
| `ink` | The default. Near-black buttons with a lime accent; lime buttons in dark mode |
| `petrol` | Teal |
| `cobalt` | Blue |
| `savanna` | Burnt orange, on warm grays |
| `ocean` | Sky blue, on slate in dark mode |
| `forest` | Green, with rounder corners |
| `mono` | Black and white, with square corners |
| `contrast` | High contrast: black on white with blue buttons; white on black with yellow buttons in dark mode |

Try them in the [live demo](https://demo.larakit.com). A [plugin](../plugins.md) can bring presets of its own, which
you choose by the plugin's id and the preset's name, such as `Preset: "acme/night"`.

### Dark mode

With `Mode: "system"`, the panel follows the visitor's computer, and the visitor can choose light, dark or system in
the user menu (or with a button in the topbar when the panel has no user menu). The browser remembers the choice.

`light` or `dark` fixes the mode: everyone sees it, and there is no choice to make.

```go
Theme: larakit.Theme{Mode: "dark"},
```

```rust
.theme(Theme {
    mode: "dark".into(),
    ..Default::default()
})
```

### Tokens

Tokens are the named values that the whole UI is drawn with. `Tokens` sets them for both modes; `Light` and `Dark`
set them for one mode. The order is the preset, then `Tokens`, then `Light` or `Dark`: the last one wins.

```go
Theme: larakit.Theme{
	Preset: "ocean",
	Tokens: map[string]string{"primary": "#7c3aed", "radius": "0.25rem"},
	Dark:   map[string]string{"primary": "#a78bfa"},
},
```

```rust
.theme(Theme {
    preset: "ocean".into(),
    tokens: Tokens::from([
        ("primary".into(), "#7c3aed".into()),
        ("radius".into(), "0.25rem".into()),
    ]),
    dark: Tokens::from([("primary".into(), "#a78bfa".into())]),
    ..Default::default()
})
```

| Token | What it colors or sets |
|---|---|
| `bg` | The page's background |
| `surface` | Cards, tables, forms, menus and dialogs |
| `text` | Text |
| `muted` | Quieter text, such as hints and headings of the menu |
| `border` | Lines and borders |
| `primary` | Main buttons, checkboxes, the focus ring and the count on the bell |
| `on-primary` | Text on `primary` |
| `accent` | Soft highlights: the current menu entry, badges, selected rows and the chosen search result |
| `on-accent` | Text on `accent` |
| `danger` | Errors, invalid fields and dangerous actions, such as delete |
| `chart` | The first color of charts |
| `chart-2`, `chart-3`, `chart-4` | The other colors of charts |
| `radius` | How round corners are, such as `0.6rem` (the default) or `0` |
| `font` | The font, as a CSS `font-family` list |
| `space` | A factor for spacing. `1` is the default; `0.9` is a little tighter |

Colors take any CSS color, such as `#7c3aed` or `oklch(55% 0.2 290)`. When you set `primary` without `on-primary`,
the UI picks black or white text, whichever reads better on it. When you set `primary` without `chart`, charts follow
`primary` too.

A value may not contain `;`, `{`, `}`, `<`, `>` or `url(`. Such a value stops the application, so a token can't carry
more CSS than one value.

The list of tokens is part of the protocol: `larakit.TokenNames` in Go, `larakit::TOKENS` in Rust, and
[`protocol/theme.json`](../../protocol/theme.json).

### Fonts and radius

`font` sets the font of the whole panel. A font installed on most computers needs nothing else:

```go
Tokens: map[string]string{"font": "Georgia, serif", "radius": "0", "space": "0.9"},
```

```rust
tokens: Tokens::from([
    ("font".into(), "Georgia, serif".into()),
    ("radius".into(), "0".into()),
    ("space".into(), "0.9".into()),
]),
```

To use a web font, serve its files from your own site and declare it with `@font-face` in a
[stylesheet](#your-own-css). Then name it in `font`. The panel's Content Security Policy only loads fonts from your own
site, so a font from another site needs a [wider policy](configuration.md#content-security-policy).

### Your own CSS

`Stylesheets` loads CSS files of your own after Larakit's, for anything tokens can't reach. Each is a path on your
own site, starting with `/`; another site's address stops the application.

```go
Theme: larakit.Theme{Stylesheets: []string{"/css/panel.css"}},
```

```rust
.theme(Theme {
    stylesheets: vec!["/css/panel.css".into()],
    ..Default::default()
})
```

Each token is a CSS variable named `--lk-` and the token, such as `--lk-primary`. The parts of the UI have a stable
`data-lk` attribute, and some also have `data-name`: `nav-item`, `main`, `column`, `cell`, `field` and `widget`. Both
are public API, so your CSS keeps working when Larakit changes inside.

```css
/* The title column, a little wider and bold. */
[data-lk="cell"][data-name="title"] { min-width: 16rem; font-weight: 600; }

/* The posts screen in the menu, in the primary color. */
[data-lk="nav-item"][data-name="posts"] { color: var(--lk-primary); }
```

Other parts include `nav`, `topbar`, `brand`, `table`, `row`, `form`, `section`, `tabs`, `dashboard`, `stat` and
`empty`. The browser's inspector shows the rest.

## Layout

| Go | Rust | Values | What it does |
|---|---|---|---|
| `Nav` | `nav` | `side` (default), `top` | The menu at the side or as a row at the top |
| `Topbar` | `topbar` | `on` (default), `off` | Without the topbar, the user menu, the bell and the other buttons are at the bottom of the side menu |
| `Width` | `width` | `full` (default), `narrow` | Pages as wide as the window, or narrower and centered |
| `Form` | `form` | `dialog` (default), `drawer`, `page` | Where forms open |
| `Groups` | `groups` | `fixed` (default), `collapsible` | Whether the menu's groups fold away. See [Navigation](navigation.md#groups-that-fold-away) |

An unknown value stops the application.

```go
Layout: larakit.Layout{Nav: "side", Topbar: "off", Width: "narrow", Form: "page", Groups: "collapsible"},
```

```rust
.layout(Layout {
    nav: "side".into(),
    topbar: "off".into(),
    width: "narrow".into(),
    form: "page".into(),
    groups: "collapsible".into(),
})
```

### Where forms open

- `dialog` opens a form in the middle of the page, over the table.
- `drawer` opens it at the side of the page, so the table stays in sight.
- `page` gives each record pages of its own, with addresses you can share: `#/posts/new` to create,
  `#/posts/7` to view and `#/posts/7/edit` to edit. A new record opens for editing once it is saved.

In every case, a form someone changed asks before it closes, and two people editing one record never overwrite each
other. [Forms](../resources/forms.md) has the rest.

## Going further

A [plugin](../plugins.md) can replace whole parts of the UI: the menu, the topbar, the table, the form or the
dashboard.
