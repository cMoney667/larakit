---
title: Filters
description: Let people narrow a table down with selects, dates, yes or no, toggles and filters of your own.
---

# Filters

Filters narrow a table down to some records, such as the drafts of one author. They sit behind the Filters button
above the table, the chosen ones show as chips that remove them with a click, and each one is part of the table's
address, so a link can open the table already filtered.

```go
larakit.For[models.Post]("posts", "Posts").
	Filters(
		larakit.SelectFilter[models.Post]("status", "Status",
			larakit.Choice{Value: "draft", Label: "Draft"},
			larakit.Choice{Value: "published", Label: "Published"},
		),
		larakit.SelectFilterFrom[models.Post, models.User]("user_id", "Author", "name", nil),
		larakit.DateFilter[models.Post]("published_at", "Published"),
	)
```

```rust
Resource::new("posts", "Posts", Post::query)
    .filters([
        select_filter(
            "status",
            "Status",
            Post::status,
            [
                Choice::new("draft", "Draft"),
                Choice::new("published", "Published"),
            ],
        ),
        select_filter_from("user_id", "Author", Post::user_id, User::query, User::name),
        date_filter("published_at", "Published", Post::published_at),
    ])
```

Each filter has a name and a label. The name must be unique in the resource, since it is the filter's name in the
address. Filters work together: a record must pass all of them, and each one stays apart from the others, so an
"or" inside one filter can't undo the rest.

## Kinds of filters

| Go | Rust | Keeps the records |
|---|---|---|
| `SelectFilter` | `select_filter` | whose column has the chosen value. |
| `SelectFilterFrom` | `select_filter_from` | that belong to a chosen record of another model, such as an author. |
| `DateFilter` | `date_filter` | whose column is between two days. |
| `YesNoFilter` | `yes_no_filter` | for which a yes or no holds. |
| `EmptyFilter` | (use `yes_no_filter`) | whose column has a value, or the ones without. |
| `ToggleFilter` | `toggle_filter` | that a query of yours chooses, while it is on. |
| `SelectFilter(...).Query(...)` | `custom_filter` | that a query of yours chooses for the chosen values. |

### Select

`SelectFilter` keeps the records whose column has the chosen value. In Go, the filter's name is the column, which must
hold text or a whole number. In Rust, you pass the column after the label.

```go
larakit.SelectFilter[models.Post]("status", "Status",
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
)
```

```rust
select_filter(
    "status",
    "Status",
    Post::status,
    [
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ],
)
```

A choice can also have a group heading, a description and be disabled. In Go these are the `Group`, `Description`
and `Disabled` fields of `Choice`, in Rust the `group`, `description` and `disabled` methods. [Selects and
relations](selects-and-relations.md) covers choices in more depth. A value that isn't one of the choices is refused.

### A record of another model

`SelectFilterFrom` keeps the records that belong to a chosen record of another model, such as the posts of one
author. Its choices come from the server, which searches them as people type, so it suits long lists.

```go
// The name is the column that holds the user's key. "name" is the column of User that people see.
larakit.SelectFilterFrom[models.Post, models.User]("user_id", "Author", "name", nil)
```

```rust
select_filter_from("user_id", "Author", Post::user_id, User::query, User::name)
```

The last argument in Go, and `User::query` in Rust, decide which records people can choose from. In Go, `nil` is all
of them. To offer only some, narrow the query:

```go
larakit.SelectFilterFrom[models.Post, models.User]("user_id", "Author", "name",
	func(ctx context.Context, q *model.Builder[models.User]) *model.Builder[models.User] {
		return q.WhereEq("is_author", true)
	})
```

```rust
select_filter_from("user_id", "Author", Post::user_id, || {
    User::query().filter(User::is_author.eq(true))
}, User::name)
```

### Dates

`DateFilter` keeps the records whose column is between two days, both included. Either day may be left out. Days start
at midnight UTC. In Go the column holds a `time.Time`, in Rust a `Timestamp`, and it may be empty in both.

```go
larakit.DateFilter[models.Post]("published_at", "Published")
```

```rust
date_filter("published_at", "Published", Post::published_at)
```

### Yes or no

In Go, `YesNoFilter` reads a column that is true or false. `EmptyFilter` asks whether a column has a value: "Yes"
keeps the records where it isn't null, "No" the ones where it is.

```go
larakit.YesNoFilter[models.Post]("featured", "Featured")
larakit.EmptyFilter[models.Post]("topic_id", "Has a topic").Labels("With a topic", "Without")
```

In Rust, `yes_no_filter` takes a condition for "yes" and one for "no", so it covers both.

```rust
yes_no_filter(
    "featured",
    "Featured",
    || Post::featured.eq(true),
    || Post::featured.eq(false),
)
yes_no_filter(
    "scheduled",
    "Scheduled",
    || Post::published_at.is_not_null(),
    || Post::published_at.is_null(),
)
.labels("Scheduled", "Not yet")
```

`Labels` renames the two options, which are "Yes" and "No" otherwise.

### Toggle

`ToggleFilter` is a checkbox. While it is on, it keeps the records that your query chooses. In Go, the query gets the
request's context, so it can depend on who is signed in:

```go
larakit.ToggleFilter[models.Post]("mine", "Only mine", func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
	return q.WhereEq("user_id", currentUserID(ctx))
})
```

In Rust, `toggle_filter` takes a condition. It gets no request, so it is the same for everyone:

```rust
toggle_filter("popular", "Popular", || Post::views.ge(1000))
```

### Filters of your own

To decide yourself which records the chosen values keep, give a select filter a `Query` in Go. Its name is then free,
it doesn't need to be a column.

```go
larakit.SelectFilter[models.Post]("age", "Age",
	larakit.Choice{Value: "week", Label: "This week"},
	larakit.Choice{Value: "older", Label: "Older"},
).Query(func(ctx context.Context, q *model.Builder[models.Post], values []string) *model.Builder[models.Post] {
	weekAgo := time.Now().AddDate(0, 0, -7)
	if values[0] == "week" {
		return q.Where("created_at", ">=", weekAgo)
	}
	return q.Where("created_at", "<", weekAgo)
})
```

In Rust, `custom_filter` takes the choices and a function that turns the chosen values into a condition.

```rust
custom_filter(
    "reach",
    "Reach",
    [Choice::new("small", "Under 100 views"), Choice::new("large", "100 views or more")],
    |values| {
        if values[0] == "small" {
            Post::views.lt(100)
        } else {
            Post::views.ge(100)
        }
    },
)
```

`values` holds the chosen values, one unless the filter is `Multiple`, and is never empty. Larakit has already checked
that each one is one of the choices.

## Options

| Go | Rust | What it does |
|---|---|---|
| `Multiple()` | `multiple()` | Lets people choose several values. A record needs one of them. |
| `Searchable()` | `searchable()` | Puts a search box in the select. |
| `Native()` | `native()` | Uses the browser's own select. |
| `Placeholder(text)` | `placeholder(text)` | Text shown while nothing is chosen. |
| `Labels(yes, no)` | `labels(yes, no)` | Renames the two options of a yes or no filter. |
| `Default(value)` | `default_value(value)` | Chosen when the table opens. |
| `Column(column)` | — | The column to compare, when it isn't the filter's name, for every kind of filter but a toggle. Go only: in Rust every filter takes its column. |
| `Query(query)` | `custom_filter` | Your own query for the chosen values. |

## Layout and deferred filters

Two resource methods control how the filter bar behaves:

| Go | Rust | What it does |
|---|---|---|
| `FiltersLayout(layout)` | `filters_layout(layout)` | Where filters render: `"popover"` (default), `"above"` (inline bar), or `"modal"`. |
| `DeferFilters()` | `defer_filters()` | Waits to re-query the table until the visitor clicks Apply. |

```go
larakit.For[models.Post]("posts", "Posts").
	Filters(/* ... */).
	FiltersLayout("above").
	DeferFilters()
```

```rust
Resource::new("posts", "Posts", Post::query)
    .filters([/* ... */])
    .filters_layout("above")
    .defer_filters()
```

`Multiple`, `Searchable`, `Native` and `Placeholder` only work on filters that are a select. The panel refuses to start
when a date or toggle filter is `Multiple`, and in Go also when it has one of the other three.

```go
larakit.SelectFilter[models.Post]("status", "Status",
	larakit.Choice{Value: "draft", Label: "Draft"},
	larakit.Choice{Value: "published", Label: "Published"},
).Multiple().Default([]string{"draft"})
```

```rust
select_filter(
    "status",
    "Status",
    Post::status,
    [
        Choice::new("draft", "Draft"),
        Choice::new("published", "Published"),
    ],
)
.multiple()
.default_value(["draft"])
```

### Defaults

`Default` takes one value, or a list of them for a `Multiple` filter. A toggle takes `"on"`. People can still clear a
default, and an address that names the filter takes its place.

```go
// onlyMine is the query of the toggle above.
larakit.ToggleFilter[models.Post]("mine", "Only mine", onlyMine).Default("on")
```

```rust
toggle_filter("popular", "Popular", || Post::views.ge(1000)).default_value("on")
```

### A name that isn't the column

In Go, the filter's name is also the column it compares. `Column` names another column, so the address can stay
short. It works for `SelectFilter` and `SelectFilterFrom`, the filters that compare a column with the chosen value.

```go
larakit.SelectFilterFrom[models.Post, models.Topic]("topic", "Topic", "name", nil).Column("topic_id")
```

In Rust, you always pass the column, so the name is free:

```rust
select_filter_from("topic", "Topic", Post::topic_id, Topic::query, Topic::name)
```

## Addresses

A filter is written in the table's address as `filter.` and its name. A dashboard or a link of your own can open a
table already filtered this way:

| Filter | In the address |
|---|---|
| A select | `posts?filter.status=draft` |
| Several values | `posts?filter.status=draft&filter.status=published` |
| A record of another model | `posts?filter.user_id=7` |
| Dates | `posts?filter.published_at=2026-01-01&filter.published_at=2026-01-31` |
| From a day on | `posts?filter.published_at=2026-01-01&filter.published_at=` |
| Yes or no | `posts?filter.featured=yes` |
| A toggle | `posts?filter.mine=on` |

In the browser, these follow `#/`, as in `/admin#/posts?filter.status=draft&sort=-published_at`. A dashboard's links
leave it out. [Tables](tables.md#addresses) shows the rest of the address, and [Dashboards](../dashboards.md) how
charts link to the records behind them.

The server checks every filter it is given: a name that isn't a filter, a value that isn't one of the choices, too
many values or a date that isn't one are refused.
