---
title: Infolists
description: Dedicated read-only record views with formatted entries, repeatables, conditional visibility, and shared layout groups.
---

# Infolists

By default, a `Viewable` resource renders its [form](forms.md) read-only when a visitor views a record. Defining an `Infolist` replaces that read-only form with a dedicated view layout built from read-only entries—even on read-only resources that have no form at all.

Configuring an infolist automatically marks the resource as viewable.

## Defining an infolist

In Go, call `Infolist(items...)` on the resource (or build a reusable spec with `NewInfolist(items...).Columns(n)` and attach it with `WithInfolist`). In Rust, pass `infolist_items![...]` to `.infolist(...)` and optionally set `.infolist_columns(n)`.

```go
larakit.For[models.User]("users", "Users").
	Columns(larakit.Text("name", "Name")).
	Infolist(
		larakit.Callout("Profile summary").
			Description("Read-only account record.").
			Icon("user").
			Color("info"),
		larakit.Section("Details",
			larakit.TextEntry("name", "Name").Icon("user").Copyable(),
			larakit.BadgeEntry("role", "Role").Colors(map[string]string{"admin": "success"}),
			larakit.BoolEntry("active", "Active").TrueIcon("check").FalseIcon("x"),
			larakit.TextEntry("balance", "Balance").Money("EUR").Cents(),
		).Columns(2).Collapsible(),
	).
	InfolistColumns(2)
```

```rust
Resource::new("users", "Users", User::query)
    .columns([text("name", "Name", |u: &User| u.name.clone())])
    .infolist(infolist_items![
        callout("Profile summary")
            .description("Read-only account record.")
            .icon("user")
            .color("info"),
        section(
            "Details",
            infolist_items![
                text_entry("name", "Name", |u: &User| u.name.clone())
                    .icon("user")
                    .copyable(),
                badge_entry("role", "Role", |u: &User| u.role.clone())
                    .colors([("admin", "success")]),
                bool_entry("active", "Active", |u: &User| u.active)
                    .true_icon("check")
                    .false_icon("x"),
                text_entry("balance", "Balance", |u: &User| u.balance)
                    .money("EUR")
                    .cents(),
            ],
        )
        .columns(2)
        .collapsible(),
    ])
    .infolist_columns(2)
```

In Go, entry keys follow the same rules as [columns](columns.md#keys-and-values): `user.name` follows a `belongs_to` relationship, and Larakit eager-loads referenced relations automatically.

## Kinds of entries

| Go | Rust | Displays |
| --- | --- | --- |
| `TextEntry(key, label)` | `text_entry(key, label, read)` | Plain, formatted (`Date`, `DateTime`, `Time`, `Since`, `Number`, `Money`), or bulleted list text. |
| `BadgeEntry(key, label)` | `badge_entry(key, label, read)` | Colored status badge with `Colors` and `Labels`. |
| `BoolEntry(key, label)` | `bool_entry(key, label, read)` | Check/cross icon (customizable with `TrueIcon` and `FalseIcon`). |
| `IconEntry(key, label)` | `icon_entry(key, label, read)` | Named icon from the panel's icon set, with optional `Tone` and `Size`. |
| `ImageEntry(key, label)` | `image_entry(key, label, read)` | Image with optional `Size` (px) and `Round`. |
| `ColorEntry(key, label)` | `color_entry(key, label, read)` | CSS color swatch and hex value. |
| `KeyValueEntry(key, label)` | `key_value_entry(key, label, read)` | Key/value table for map/object fields. |
| `RichEntry(key, label)` | `rich_entry(key, label, read)` | Sanitized rich HTML prose. |
| `MarkdownEntry(key, label)` | `markdown_entry(key, label, read)` | Rendered Markdown content. |
| `CodeEntry(key, label)` | `code_entry(key, label, read)` | Monospace / syntax-highlighted source code block. |
| `RepeatableEntry(key, label, entries...)` | `repeatable_entry(key, label, entries, read)` | List of structured sub-items, rendered with nested entries. |

In Rust, sub-entries inside `repeatable_entry` use `nothing` for their read closure:

```go
larakit.RepeatableEntry("events", "Events",
	larakit.TextEntry("kind", "Event"),
	larakit.TextEntry("at", "At").DateTime(),
).Columns(2)
```

```rust
repeatable_entry(
    "events",
    "Events",
    [
        text_entry("kind", "Event", nothing),
        text_entry("at", "At", nothing).date_time(),
    ],
    |u: &User| u.events.clone(),
)
.columns(2)
```

## Entry options

| Go | Rust | What it does |
| --- | --- | --- |
| `Date()`, `DateTime()`, `Time()`, `Since()` | `date()`, `date_time()`, `time()`, `since()` | Formats timestamps and dates in the visitor's locale and time zone. |
| `Number(decimals)`, `Money(curr)`, `Cents()` | `number(decimals)`, `money(curr)`, `cents()` | Formats numbers and currencies. |
| `Prefix(s)`, `Suffix(s)` | `prefix(s)`, `suffix(s)` | Text before or after the value. |
| `Limit(n)` | `limit(n)` | Truncates text after `n` characters with full text in a tooltip. |
| `Copyable()` | `copyable()` | Copies the value to the clipboard when clicked. |
| `Placeholder(s)`, `Tooltip(s)` | `placeholder(s)`, `tooltip(s)` | Fallback when empty and hover tooltip. |
| `Colors(map)`, `Labels(map)` | `colors(...)`, `labels(...)` | Maps values to tones or display labels (`BadgeEntry`, `IconEntry`, `BoolEntry`). |
| `Round()`, `Size(px)` | `round()`, `size(px)` | Circular crop or pixel size (`ImageEntry`, `IconEntry`). |
| `Icon(name)`, `IconColor(tone)`, `Tone(tone)` | `icon(name)`, `icon_color(tone)`, `tone(tone)` | Icon and tone colors (any of the 12 tones). |
| `TrueIcon(name)`, `FalseIcon(name)` | `true_icon(name)`, `false_icon(name)` | Custom icons on `BoolEntry`. |
| `Bulleted()` | `bulleted()` | Renders a list of values as bullet points (`TextEntry`). |
| `Span(n)`, `SpanFull()` | `span(n)`, `span_full()` | How many grid columns (1–12) the entry takes. |
| `Columns(n)` | `columns(n)` | Sub-columns inside a `RepeatableEntry`. |
| `VisibleWhen(k, v...)`, `HiddenWhen(k, v...)` | `visible_when(k, v)`, `hidden_when(k, v)` | Conditional visibility in the browser. |
| `AllowSee(fn)` | `allow_see(fn)` | Server-side per-request visibility check; omitted from the API when false. |

## Layout groups

Infolists reuse the same layout groups as [forms](forms.md#layout): `Section`, `Fieldset`, `Grid`, `Tabs`, `Tab`, and `Callout`, along with `Columns`, `Span`, `SpanFull`, `Description`, `Icon`, `Color`, `Badge`, `BadgeColor`, `Collapsible`, `Collapsed`, `Aside`, `Compact`, `VisibleWhen`, and `HiddenWhen`.
