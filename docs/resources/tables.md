---
title: Tables
description: Sorting, search, pages, empty states, row buttons and the other settings of a resource's table.
---

# Tables

Every resource shows its records in a table. Out of the box it has pages of 25 records, a click on a row that opens
the record, checkboxes for [bulk actions](actions.md), and on a phone each record becomes a card. This page covers
what you can change. The [columns](columns.md) and [filters](filters.md) have pages of their own.

<img alt="The orders table of the demo shop" src="../images/table.png">

## A full example

```go
larakit.For[models.Post]("posts", "Posts").
	Columns(
		larakit.Text("title", "Title").Sortable().Searchable(),
		larakit.Text("user.name", "Author").Sortable().Searchable(),
		larakit.Text("published_at", "Published").Date().Sortable(),
	).
	DefaultSort("-published_at").
	PerPage(10, 25, 50).
	DefaultPerPage(25).
	Striped().
	Empty("No posts yet", "Write the first one with New.")
```

```rust
Resource::new("posts", "Posts", || Post::query().with(Post::user))
    .columns([
        text("title", "Title", |p: &Post| p.title.clone())
            .sortable(Post::title)
            .searchable(Post::title),
        text("user.name", "Author", |p: &Post| p.user.name.clone())
            .sortable_by(|| {
                db::table("users")
                    .select([User::name])
                    .filter(User::id.eq(Post::user_id))
            })
            .searchable_by(|text| Post::user.exists_where(contains(User::name, text))),
        text("published_at", "Published", |p: &Post| p.published_at.map(|t| t.to_string()))
            .date()
            .sortable(Post::published_at),
    ])
    .default_sort("-published_at")
    .per_page([10, 25, 50])
    .default_per_page(25)
    .striped()
    .empty("No posts yet", "Write the first one with New.")
```

The Rust example needs `use laravel::db;`, `use laravel::model::Relation;` and `larakit::contains`.

## Sorting

A sortable column has a button in its heading. A click sorts by it, a second click turns the order around.

In Go, `Sortable` sorts by the column's key. A key such as `user.name` sorts by the related value, as long as each
step is a `belongs_to` relationship.

```go
larakit.Text("title", "Title").Sortable()
larakit.Text("user.name", "Author").Sortable()
```

In Rust, `sortable` takes the model's column, so the compiler checks that it exists. For a related value,
`sortable_by` takes a query that selects that one value for the current row.

```rust
text("title", "Title", |p: &Post| p.title.clone()).sortable(Post::title)
text("user.name", "Author", |p: &Post| p.user.name.clone()).sortable_by(|| {
    db::table("users")
        .select([User::name])
        .filter(User::id.eq(Post::user_id))
})
```

`DefaultSort` is the order the table opens with: the key of a sortable column, with `-` in front for descending.
Without it, the records come in the order of their key.

```go
DefaultSort("-published_at")
```

```rust
.default_sort("-published_at")
```

Records with the same value keep a stable order, so no record shows up on two pages.

## Searching

A search box appears above the table as soon as one column is searchable. It finds the records in which any
searchable column contains what was typed, ignoring case.

In Go, `Searchable` searches the column's key, which must hold text. Related values such as `user.name` work through
`belongs_to` relationships.

```go
larakit.Text("title", "Title").Searchable()
larakit.Text("user.name", "Author").Searchable()
```

In Rust, `searchable` takes a text column of the model. `searchable_by` takes a condition of your own, such as one on
a related row. `larakit::contains` is the condition that a text column contains the text, ignoring case.

```rust
text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title)
text("user.name", "Author", |p: &Post| p.user.name.clone())
    .searchable_by(|text| Post::user.exists_where(contains(User::name, text)))
```

Search reads every row. [Large tables](../performance.md) explains how to keep it fast with many records.
To search the records of every screen at once, see [global search](overview.md#global-search).

## Pages

A page has 25 records unless you say otherwise. `PerPage` lets people choose the size from a list, and the table
starts with the first one. `DefaultPerPage` starts with another one from the list.

```go
PerPage(10, 25, 50).DefaultPerPage(25)
```

```rust
.per_page([10, 25, 50]).default_per_page(25)
```

A page has from 1 to 500 records. `DefaultPerPage` alone, without `PerPage`, sets the size without a choice.

## Looks

| Go | Rust | What it does |
|---|---|---|
| `Striped()` | `striped()` | Gives every second row a background. |
| `Poll(30 * time.Second)` | `poll(Duration::from_secs(30))` | Loads the table again every so often, while the browser tab is shown. The smallest interval is one second. |
| `Empty(heading, description)` | `empty(heading, description)` | What an empty table says. The default is "Nothing found." |
| `TextButtons()` | `text_buttons()` | Writes out the Filters and Columns buttons, which are icons otherwise. |
| `IconActions()` | `icon_actions()` | Shows the buttons of a row as icons only. A button without an icon keeps its text. |

```go
larakit.For[models.Post]("posts", "Posts").
	Striped().
	Poll(30 * time.Second).
	Empty("No posts yet", "Write the first one with New.").
	TextButtons()
```

```rust
Resource::new("posts", "Posts", Post::query)
    .striped()
    .poll(std::time::Duration::from_secs(30))
    .empty("No posts yet", "Write the first one with New.")
    .text_buttons()
```

## Columns people can hide

A column marked `Toggleable` can be hidden by each person, with the Columns button above the table. `Hidden` does
the same, and starts with the column hidden. The browser remembers each person's choice.

```go
larakit.Text("topic.name", "Topic").Toggleable()
larakit.Text("created_at", "Created").DateTime().Hidden()
```

```rust
text("topic.name", "Topic", |p: &Post| p.topic.name.clone()).toggleable()
text("created_at", "Created", |p: &Post| p.created_at.to_string()).date_time().hidden()
```

The Columns button only appears when the table has such a column.

## Table tabs

Quick-filter tabs sit above the table and show per-tab counts. In Go, `NewTab[T](name, label)` creates a tab; in Rust, `Tab::new(name, label)`.

```go
larakit.For[models.Post]("posts", "Posts").
	Tabs(
		larakit.NewTab[models.Post]("all", "All").Default(),
		larakit.NewTab[models.Post]("published", "Published").
			Icon("check").Color("success").
			Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
				return q.WhereEq("status", "published")
			}),
		larakit.NewTab[models.Post]("drafts", "Drafts").
			Icon("edit").Color("warning").
			Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
				return q.WhereEq("status", "draft")
			}),
	)
```

```rust
Resource::new("posts", "Posts", Post::query).tabs([
    Tab::new("all", "All").default(),
    Tab::new("published", "Published")
        .icon("check")
        .color("success")
        .query(|q| q.filter(Post::status.eq("published"))),
    Tab::new("drafts", "Drafts")
        .icon("edit")
        .color("warning")
        .query(|q| q.filter(Post::status.eq("draft"))),
])
```

## Row grouping and reordering

`Groups` lets users group rows by a column, with an optional `DefaultGroup` (`"asc"` or `"desc"`). `Reorderable` enables drag-and-drop row reordering backed by an integer sort column in a transaction.

```go
larakit.For[models.Post]("posts", "Posts").
	Groups(
		larakit.GroupBy{Key: "status", Label: "Status", Collapsible: true},
		larakit.GroupBy{Key: "user.name", Label: "Author"},
	).
	DefaultGroup("status", "asc").
	Reorderable("sort_order")
```

```rust
Resource::new("posts", "Posts", Post::query)
    .groups([
        GroupBy::new("status", "Status").collapsible(true),
        GroupBy::new("user.name", "Author"),
    ])
    .default_group("status", "asc")
    .reorderable(Post::sort_order)
```

`Reorderable` requires `{screen}.update` and runs `AllowUpdate` on each reordered row.

## CSV export and import

`Exportable` adds CSV streaming export (`GET {path}/api/{resource}/export`) with UTF-8 BOM, RFC-4180 quoting, formula-injection escaping, and support for active filters, search, tabs, and selected IDs. `Importable` adds CSV import (`POST {path}/api/{resource}/import`) up to 5,000 rows and 10 MB.

```go
larakit.For[models.Post]("posts", "Posts").
	Exportable().
	Importable([]larakit.ImportColumn{
		{Key: "title", Label: "Title", Required: true},
		{Key: "status", Label: "Status"},
	}, func(ctx context.Context, row map[string]string) error {
		return model.Create(ctx, &models.Post{Title: row["title"], Status: row["status"]})
	})
```

```rust
Resource::new("posts", "Posts", Post::query)
    .exportable()
    .importable(
        [
            ImportColumn::new("title", "Title").required(),
            ImportColumn::new("status", "Status"),
        ],
        |row| async move {
            create!(Post {
                title: row.get("title").cloned().unwrap_or_default(),
                status: row.get("status").cloned().unwrap_or_else(|| "draft".into()),
            })
            .await?;
            Ok(())
        },
    )
```

`Importable` checks `{screen}.create` and `AllowCreate`.

## Opening a record

A click on a row opens the record: the [view page](overview.md#the-view-page) if the resource is `Viewable`,
otherwise the edit form if the person may change it. A click on a button, a link or a copyable value does its own
thing instead, and so does selecting text.

Where the record opens, in a dialog, a drawer or on a page of its own, is a setting of the panel. See
[Themes and layout](../panel/themes-and-layout.md).

## The View and Edit buttons

Each row has an Edit button when the person may change the record, and a View button when the resource is
`Viewable`. `ViewButton` and `EditButton` change how they look. Fields you leave empty keep what the button has.

```go
larakit.For[models.Post]("posts", "Posts").
	ViewButton(larakit.Button{InMenu: true}).
	EditButton(larakit.Button{Label: "Change", Icon: "edit", Color: "primary"})
```

```rust
Resource::new("posts", "Posts", Post::query)
    .view_button(Button {
        in_menu: true,
        ..Button::default()
    })
    .edit_button(Button {
        label: "Change",
        icon: "edit",
        color: "primary",
        ..Button::default()
    })
```

| Go | Rust | What it does |
|---|---|---|
| `Label` | `label` | The text. |
| `Icon` | `icon` | The icon, such as `eye` or `edit`. |
| `Color` | `color` | The color of the icon and text: `gray`, `primary`, `info`, `success`, `warning` or `danger`. |
| `IconOnly` | `icon_only` | Shows only the icon, with the label as its tooltip. |
| `NoIcon` | `no_icon` | Shows only the label. |
| `InMenu` | `in_menu` | Puts the button in the row's ⋮ menu. |

A button can't be both `IconOnly` and `NoIcon`. Your own buttons for a record are [actions](actions.md), which can
be placed and colored the same way.

## Bulk actions

Each row has a checkbox. Once some are chosen, a bar shows the bulk actions. When a whole page is chosen, a link
chooses every record that the search and filters find, on every page. `Deletable` adds a bulk Delete. [Actions](actions.md) shows how to add
your own.

## Phones

On a narrow screen, each record becomes a card, with a label and a value on each line. You don't need to set
anything for it.

## Addresses

The table's search, sort, tab, group and filters can be given in its address, so a link can open it already narrowed down:

```text
#/posts?tab=published&group=status&search=release&sort=-published_at&filter.status=draft
```

A link on a dashboard leaves out the `#/`, as in `posts?filter.status=draft`. [Filters](filters.md#addresses)
explains how each kind of filter is written, and [Dashboards](../dashboards.md) how charts link to records.
A sort that names a column that can't be sorted is left out.
