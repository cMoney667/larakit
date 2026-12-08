---
title: Kinds of filters
description: Selects, records of another model, dates, yes or no, toggles and filters of your own.
---

# Kinds of filters

<!-- go -->
| Filter | Keeps the records |
| --- | --- |
| `SelectFilter[T](name, label, choices...)` | whose column has a chosen value. |
| `SelectFilterFrom[T, R](name, label, column, query)` | that belong to a chosen record of another model, such as an author. |
| `DateFilter[T](name, label)` | whose column is between two days. |
| `YesNoFilter[T](name, label)` | whose true-or-false column is true, or false. |
| `EmptyFilter[T](name, label)` | whose column has a value, or the ones without. |
| `ToggleFilter[T](name, label, query)` | that your query chooses, while the checkbox is on. |
| `SelectFilter(...).Query(query)` | that your query chooses for the chosen values. |
<!-- /go -->
<!-- rust -->
| Filter | Keeps the records |
| --- | --- |
| `select_filter(name, label, column, choices)` | whose column has a chosen value. |
| `select_filter_from(name, label, column, query, shown)` | that belong to a chosen record of another model, such as an author. |
| `date_filter(name, label, column)` | whose column is between two days. |
| `yes_no_filter(name, label, yes, no)` | for which the "yes" condition holds, or the "no" one. |
| `empty_filter(name, label, column)` | whose column has a value, or the ones without. |
| `toggle_filter(name, label, condition)` | that your condition chooses, while the checkbox is on. |
| `custom_filter(name, label, choices, condition)` | that your condition chooses for the chosen values. |
<!-- /rust -->

## Select

A select filter keeps the records whose column has one of the chosen values. A value that isn't one of the choices
is refused.

<!-- go -->
The filter's name is the column, which must hold text or a whole number.
<!-- /go -->
<!-- rust -->
The column comes after the label, so the name is free.
<!-- /rust -->

A choice can also have a group heading and a description, and it can be disabled. [Selects and
relations](../../forms/selects/overview.md) covers choices.

## A record of another model

A select of another model's records keeps the records that belong to the chosen one, such as the posts of one
author. Its choices come from the server, which searches them as people type, so it suits long lists.

<!-- go -->
The filter's name is the column that holds the other record's key, here `user_id`, and `"name"` is the column of the
user that people see. The last argument narrows the records people can choose from; `nil` offers all of them:

```go fragment
larakit.SelectFilterFrom[models.Post, models.User]("user_id", "Author", "name",
	func(_ context.Context, q *model.Builder[models.User]) *model.Builder[models.User] {
		return q.WhereNotNull("team_id")
	})
```
<!-- /go -->
<!-- rust -->
`Post::user_id` is the column that holds the other record's key, and `User::name` is the column of the user that
people see. The query decides which records people can choose from. To offer only some, narrow it:

```rust fragment
select_filter_from(
    "user_id",
    "Author",
    Post::user_id,
    || User::query().filter(User::team_id.expr().is_not_null()),
    User::name,
)
```
<!-- /rust -->

## Dates

A date filter keeps the records whose column is between two days, both included. Either day may be left out, to
keep everything from a day on or up to a day. Days start at midnight UTC. The column holds a moment in time, and
it may be empty.

## Yes or no

A yes-or-no filter is a select with the options "Yes" and "No". Its labels rename them.

<!-- go -->
`YesNoFilter` reads a column that holds `true` or `false`. `EmptyFilter` asks whether a column has a value: "Yes"
keeps the records where it isn't null, "No" the ones where it is.
<!-- /go -->
<!-- rust -->
`yes_no_filter` takes a condition for "yes" and one for "no", so it can ask anything. `empty_filter` asks whether a
column has a value: "Yes" keeps the records where it isn't null, "No" the ones where it is.
<!-- /rust -->

## Toggle

A toggle is a checkbox. While it is on, it keeps the records that your query chooses.

<!-- go -->
The query gets the request's context, so it can depend on who is signed in. This one keeps the posts of whoever looks
at the table:

```go fragment
larakit.ToggleFilter[models.Post]("mine", "Only mine",
	func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		var id int64
		if u := auth.User[models.User](ctx); u != nil {
			id = u.ID
		}
		return q.WhereEq("user_id", id)
	})
```
<!-- /go -->
<!-- rust -->
The condition gets no request, so it is the same for everyone. For records that depend on who is signed in, narrow
the resource's [query](../../resources/listing-records.md#which-records-the-screen-reaches) or use a [tab](../overview.md#tabs).
<!-- /rust -->

## Filters of your own

<!-- go -->
To decide yourself which records the chosen values keep, give a select filter a `Query`. Its name is then free: it
doesn't need to be a column.

```go fragment
larakit.SelectFilter[models.Post]("reach", "Reach",
	larakit.Choice{Value: "small", Label: "Under 100 views"},
	larakit.Choice{Value: "large", Label: "100 views or more"},
).Query(func(_ context.Context, q *model.Builder[models.Post], values []string) *model.Builder[models.Post] {
	if values[0] == "small" {
		return q.Where("views", "<", 100)
	}
	return q.Where("views", ">=", 100)
})
```
<!-- /go -->
<!-- rust -->
To decide yourself which records the chosen values keep, use `custom_filter`. It takes the choices and a function
that turns the chosen values into a condition.

```rust fragment
custom_filter(
    "reach",
    "Reach",
    [
        Choice::new("small", "Under 100 views"),
        Choice::new("large", "100 views or more"),
    ],
    |values| {
        if values[0] == "small" {
            Post::views.lt(100)
        } else {
            Post::views.ge(100)
        }
    },
)
```
<!-- /rust -->

`values` holds the chosen values: one, or several when the filter takes several. It is never empty, and Larakit has
already checked that each value is one of the choices.
