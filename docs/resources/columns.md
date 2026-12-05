---
title: Columns
description: Every kind of column in a resource's table, and every way to format its value.
---

# Columns

A column shows one value of each record: text, a badge, a check or a cross, a picture or a color. Methods on the
column format the value, as money, a date, "3 hours ago" and more. Values of related records, such as the author's
name, work too.

```go
larakit.For[models.Post]("posts", "Posts").
	Columns(
		larakit.Text("title", "Title").Sortable().Searchable(),
		larakit.Text("user.name", "Author"),
		larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
		larakit.Image("cover", "Cover"),
		larakit.Text("published_at", "Published").Since(),
	)
```

```rust
Resource::new("posts", "Posts", || Post::query().with(Post::user))
    .columns([
        text("title", "Title", |p: &Post| p.title.clone())
            .sortable(Post::title)
            .searchable(Post::title),
        text("user.name", "Author", |p: &Post| p.user.name.clone()),
        badge("status", "Status", |p: &Post| p.status.clone())
            .colors([("draft", "warning"), ("published", "success")]),
        image("cover", "Cover", |p: &Post| p.cover.clone()),
        text("published_at", "Published", |p: &Post| p.published_at.map(|t| t.to_string())).since(),
    ])
```

Sorting and searching are covered in [Tables](tables.md#sorting).

## Keys and values

Each column has a key and a label. The label is the column's heading.

In Go, the key is a column of the model, in snake case: `published_at` is the field `PublishedAt`, or the field
whose `db` tag says so. A dot follows a relationship, so `user.name` is the `Name` of the post's `User`. Larakit
checks every key when the panel starts and loads the relationships that the columns name.

In Rust, the key is a name of your choice, and the function after the label reads the value. It may return anything
that turns into JSON: text, a number, a `bool` or an `Option`, where `None` is no value. The resource's query loads
the relationships, with `.with(Post::user)`.

```rust
Resource::new("posts", "Posts", || Post::query().with(Post::user).with(Post::topic))
    .columns([
        text("user.name", "Author", |p: &Post| p.user.name.clone()),
        text("topic.name", "Topic", |p: &Post| p.topic.name.clone()),
    ])
```

The key also names the column in the table's [address](tables.md#addresses), such as `sort=-published_at`.

## Kinds of columns

| Go | Rust | Shows |
|---|---|---|
| `Text(key, label)` | `text(key, label, read)` | The value as text. The formats below turn it into money, numbers or dates. |
| `Badge(key, label)` | `badge(key, label, read)` | The value as a badge, with a color for each value. |
| `Bool(key, label)` | `boolean(key, label, read)` | A check for true, a cross for false. |
| `Image(key, label)` | `image(key, label, read)` | A picture. The value is its address. |
| `Color(key, label)` | `color(key, label, read)` | A small swatch and the value, a CSS color such as `#bef264`. |
| `Custom(kind, key, label)` | `custom(kind, key, label, read)` | The value with a plugin's component. See [below](#columns-from-plugins). |

```go
larakit.Text("title", "Title")
larakit.Badge("status", "Status")
larakit.Bool("featured", "Featured")
larakit.Image("cover", "Cover")
larakit.Color("topic.color", "Topic color")
```

```rust
text("title", "Title", |p: &Post| p.title.clone())
badge("status", "Status", |p: &Post| p.status.clone())
boolean("featured", "Featured", |p: &Post| p.featured)
image("cover", "Cover", |p: &Post| p.cover.clone())
color("topic.color", "Topic color", |p: &Post| p.topic.color.clone())
```

A `Bool` column also counts `1`, `"1"` and `"true"` as true.

## Formats

A format turns a text or badge column's value into something easier to read, in the visitor's language. Other kinds
of columns have no format.

| Go | Rust | Shows |
|---|---|---|
| `Money("EUR")` | `money("EUR")` | An amount in a currency, such as €19.99. The currency is three capital letters. |
| `Money("EUR").Cents()` | `money("EUR").cents()` | The same, for an amount kept in cents: `1999` is €19.99. |
| `Number(2)` | `number(2)` | A number with this many decimals, from 0 to 20, such as 1,234.50. |
| `Date()` | `date()` | The date, such as Mar 4. A date of another year shows the year. |
| `DateTime()` | `date_time()` | The date and the time of day. |
| `Time()` | `time()` | The time of day. |
| `Since()` | `since()` | How long ago, such as "3 hours ago". |

```go
larakit.Text("price", "Price").Money("EUR")
larakit.Text("views", "Views").Number(0)
larakit.Text("published_at", "Published").Date()
larakit.Text("created_at", "Created").DateTime()
larakit.Text("updated_at", "Updated").Since()
```

```rust
text("price", "Price", |p: &Post| p.price).money("EUR")
text("views", "Views", |p: &Post| p.views).number(0)
text("published_at", "Published", |p: &Post| p.published_at.map(|t| t.to_string())).date()
text("created_at", "Created", |p: &Post| p.created_at.to_string()).date_time()
text("updated_at", "Updated", |p: &Post| p.updated_at.to_string()).since()
```

`Money` shows the value as it is, in whole units such as `19.99`. Many apps keep money in cents, as a whole number,
so that sums are exact. Add `Cents()` (Rust: `.cents()`) and the browser divides the value by the currency's smallest
unit: by 100 for EUR, by 1 for JPY, by 1000 for KWD.
Times are shown in the visitor's time zone. A date without a time, such as `2026-03-04`, is the same day everywhere.

## Text around the value

| Go | Rust | What it does |
|---|---|---|
| `Prefix(text)` | `prefix(text)` | Text before the value, such as `#`. |
| `Suffix(text)` | `suffix(text)` | Text after the value, such as ` views`. |
| `Description(key)` | `description(read)` | Another value in small text below this one. |
| `Placeholder(text)` | `placeholder(text)` | Text shown when there is no value. |
| `Tooltip(text)` | `tooltip(text)` | Text shown when the mouse is on the value. |
| `Limit(n)` | `limit(n)` | Cuts the text after `n` letters. The whole text is in its tooltip. |

```go
larakit.Text("id", "ID").Prefix("#")
larakit.Text("views", "Views").Number(0).Suffix(" views")
larakit.Text("title", "Title").Limit(40).Description("body")
larakit.Text("topic.name", "Topic").Placeholder("None")
larakit.Text("status", "Status").Tooltip("Drafts are only seen in the panel")
```

```rust
text("id", "ID", |p: &Post| p.id).prefix("#")
text("views", "Views", |p: &Post| p.views).number(0).suffix(" views")
text("title", "Title", |p: &Post| p.title.clone())
    .limit(40)
    .description(|p: &Post| p.body.clone())
text("published_at", "Published", |p: &Post| p.published_at.map(|t| t.to_string()))
    .since()
    .placeholder("Not yet")
text("status", "Status", |p: &Post| p.status.clone()).tooltip("Drafts are only seen in the panel")
```

In Go, `Description` takes the key of another column of the model, which may be related, such as `user.email`. In
Rust it takes a function that reads the value.

## Layout and behavior

| Go | Rust | What it does |
|---|---|---|
| `Icon(name)` | `icon(name)` | Shows an icon alongside the column value. |
| `IconAfter()` | `icon_after()` | Places the column icon after the value instead of before it. |
| `IconColors(map)` | `icon_colors([(val, tone)])` | Sets the icon's color tone per cell value. |
| `Center()` | `center()` | Puts the value in the middle of the column. |
| `End()` | `end()` | Puts the value at the end of the column, which suits numbers. |
| `NoWrap()` | `no_wrap()` | Keeps the value on one line. |
| `Copyable()` | `copyable()` | Copies the value when someone clicks it. |
| `Toggleable()` | `toggleable()` | Lets people hide the column. |
| `Hidden()` | `hidden()` | Hides the column until someone shows it. |

```go
larakit.Text("price", "Price").Money("EUR").End()
larakit.Bool("featured", "Featured").Center()
larakit.Text("created_at", "Created").DateTime().NoWrap().Hidden()
larakit.Text("id", "ID").Copyable()
```

```rust
text("price", "Price", |p: &Post| p.price).money("EUR").end()
boolean("featured", "Featured", |p: &Post| p.featured).center()
text("created_at", "Created", |p: &Post| p.created_at.to_string())
    .date_time()
    .no_wrap()
    .hidden()
text("id", "ID", |p: &Post| p.id).copyable()
```

[Tables](tables.md#columns-people-can-hide) explains how people hide and show columns.

## Badges

`Colors` gives a badge a color for each value: `gray`, `primary`, `info`, `success`, `warning` or `danger`.
`Labels` sets the text it shows for each value. A value without a color keeps the plain badge look, and a value without
a label shows itself.

```go
larakit.Badge("status", "Status").
	Colors(map[string]string{"draft": "warning", "published": "success"}).
	Labels(map[string]string{"draft": "Draft", "published": "Published"})
```

```rust
badge("status", "Status", |p: &Post| p.status.clone())
    .colors([("draft", "warning"), ("published", "success")])
    .labels([("draft", "Draft"), ("published", "Published")])
```

When the form or a filter has a select with the same key, the badge already shows the labels of its options, so you
often don't need `Labels`. Only badges have colors and labels.

## Pictures

An `Image` column is 40 pixels high. `Size` sets another height, up to 1000, and `Round` shows the picture as a
circle, which suits avatars.

```go
larakit.Image("cover", "Cover").Size(64)
larakit.Image("user.avatar", "Author").Round()
```

```rust
image("cover", "Cover", |p: &Post| p.cover.clone()).size(64)
image("user.avatar", "Author", |p: &Post| p.user.avatar.clone()).round()
```

The value is the picture's address. For files uploaded with a form, see [File uploads](uploads.md).

## Inline editable columns

Columns can be edited directly inside the table without opening a modal or edit page.

| Go | Rust | What it edits |
|---|---|---|
| `EditableToggle()` | `editable_toggle(save)` | A boolean switch inline in the cell. |
| `EditableSelect(choices...)` | `editable_select(choices, save)` | Picks one of `choices` inline. |
| `EditableText()` | `editable_text(save)` | Edits text inline. |
| `EditableNumber()` | `editable_number(save)` | Edits a number inline. |
| `Resource.UpdateCell(col, fn)` | (handled in `save` closure) | Custom saver for a column (Go). |
| `Resource.AllowEditCell(col, fn)` | `Column::allow_edit(check)` | Per-row permission check for editing that cell. |

In Go, `larakit.ToggleColumn`, `larakit.SelectColumn` and `larakit.TextInputColumn` are shorthand constructors, and Larakit automatically writes scalar fields on the model in a locked transaction (or calls `UpdateCell` for custom/related logic). In Rust, pass the async saver closure directly to `editable_*`:

```go
larakit.For[models.Post]("posts", "Posts").
	Columns(
		larakit.Text("title", "Title").EditableText(),
		larakit.Badge("status", "Status").EditableSelect(
			larakit.Choice{Value: "draft", Label: "Draft"},
			larakit.Choice{Value: "published", Label: "Published"},
		),
		larakit.Bool("featured", "Featured").EditableToggle(),
	).
	AllowEditCell("status", func(ctx context.Context, p *models.Post) bool { return isEditor(ctx) })
```

```rust
Resource::new("posts", "Posts", Post::query).columns([
    text("title", "Title", |p: &Post| p.title.clone())
        .editable_text(|mut post: Post, value: String| async move {
            update!(post { title: value }).await?;
            Ok(post)
        }),
    badge("status", "Status", |p: &Post| p.status.clone())
        .editable_select(
            [Choice::new("draft", "Draft"), Choice::new("published", "Published")],
            |mut post: Post, value| async move {
                update!(post { status: value.as_str().unwrap_or("draft").to_string() }).await?;
                Ok(post)
            },
        )
        .allow_edit(|request, _| is_editor(request)),
    boolean("featured", "Featured", |p: &Post| p.featured)
        .editable_toggle(|mut post: Post, value: bool| async move {
            update!(post { featured: value }).await?;
            Ok(post)
        }),
])
```

Inline editing requires the `{screen}.update` permission and passes the resource's `AllowUpdate` check.

## Column summaries

`Summarize` (`summarize` in Rust) shows aggregate calculations in the table footer across all matching records.

| Go | Rust | Calculation |
|---|---|---|
| `Sum()` | `Summary::sum()` | Sum of numeric values |
| `Avg()` | `Summary::avg()` | Average of numeric values |
| `Min()` | `Summary::min()` | Minimum value |
| `Max()` | `Summary::max()` | Maximum value |
| `Count()` | `Summary::count()` | Count of non-empty values |

Summaries support `.Label(s)` / `.label(s)`, `.HiddenLabel()` / `.hidden_label()`, `.Money(curr)` / `.money(curr)`, `.Cents()` / `.cents()`, `.Number(decimals)` / `.number(decimals)`, `.Prefix(s)` / `.prefix(s)`, and `.Suffix(s)` / `.suffix(s)`:

```go
larakit.Text("amount", "Amount").Money("USD").Cents().
	Summarize(
		larakit.Sum().Label("Total").Money("USD").Cents(),
		larakit.Avg().Label("Average").Money("USD").Cents(),
	)
```

```rust
text("amount", "Amount", |o: &Order| o.amount)
    .money("USD")
    .cents()
    .summarize([
        Summary::sum().label("Total").money("USD").cents(),
        Summary::avg().label("Average").money("USD").cents(),
    ])
```

## Columns from plugins

A plugin can bring a kind of column of its own, such as stars for a rating. `Custom` names it as `plugin/name`, and
`Props` gives it settings besides the value.

```go
larakit.Custom("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5})
```

```rust
custom("stars/stars", "rating", "Rating", |p: &Post| p.rating.clone())
    .props(serde_json::json!({ "max": 5 }))
```

The panel refuses to start when no installed plugin has that column. [Plugins](../plugins.md) shows how to make one.

## Checks when the panel starts

The panel checks the columns once, when it starts, and stops with a message if one is wrong:

- a key that the model doesn't have (Go only, since Rust reads values with functions),
- a currency that isn't three capital letters, or more than 20 decimals,
- a size over 1000 pixels,
- a format on a column that isn't text or a badge,
- colors or labels on a column that isn't a badge, or a color that doesn't exist,
- `Round` or `Size` on a column that isn't a picture.
