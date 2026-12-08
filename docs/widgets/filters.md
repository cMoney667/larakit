---
title: Filters
description: Filters of one widget, and the date filter of the whole dashboard.
---

# Filters

A widget can have filters of its own, and a date filter at the top of the dashboard changes every widget.

## Widget filters

A widget can have filters of its own: selects in its top corner that change only that widget. The function reads
the chosen value; when nothing is chosen, it gets the filter's default.

```go
// admin/order_count.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// OrderCount counts the orders of the status that its filter chooses.
func OrderCount() *larakit.Widget {
	return larakit.Stats("order-count", "Orders", func(ctx context.Context) ([]larakit.Stat, error) {
		q := model.Query[models.Order]()
		if status := larakit.WidgetFilter(ctx, "status"); status != "" {
			q = q.WhereEq("status", status)
		}
		n, err := q.Count(ctx)
		return []larakit.Stat{{Label: "Orders", Value: n, Icon: "cart"}}, err
	}).
		Filters(larakit.FilterSpec{
			Name: "status", Label: "Status", Default: "paid",
			Options: []larakit.Choice{
				{Value: "pending", Label: "Pending"},
				{Value: "paid", Label: "Paid"},
				{Value: "shipped", Label: "Shipped"},
			},
		}).
		Empty("No orders of this status").
		Assistive("The number of orders of the chosen status")
}
```

```rust
// src/admin/order_count.rs
use larakit::{Choice, Stat, Widget, select_filter, stats_with_request};

use crate::models::Order;

/// Counts the orders of the status that its filter chooses.
pub fn widget() -> Widget {
    stats_with_request("order-count", "Orders", |request| {
        let status = larakit::widget_filter(request, "status");
        async move {
            let mut q = Order::query();
            if let Some(status) = status {
                q = q.filter(Order::status.eq(status));
            }
            let n = q.count().await?;
            Ok(vec![Stat::new("Orders", n).icon("cart")])
        }
    })
    .filters([select_filter(
        "status",
        "Status",
        Order::status,
        [
            Choice::new("pending", "Pending"),
            Choice::new("paid", "Paid"),
            Choice::new("shipped", "Shipped"),
        ],
    )])
    .empty("No orders of this status")
    .assistive("The number of orders of the chosen status")
}
```

The widget gets a Status select in its corner. Choosing "Shipped" loads the widget again with the shipped orders;
the other widgets stay as they are. With <!-- go -->`DeferFilters()`<!-- /go --><!-- rust -->`.defer_filters(true)`<!-- /rust -->,
the widget waits until the visitor clicks Apply.

<!-- go -->
`WidgetFilter` reads the value the browser sent, or the filter's `Default`. Check it like any input before you use it
for more than a comparison.
<!-- /go -->
<!-- rust -->
`larakit::widget_filter` reads the value the browser sent, or `None`. Check it like any input before you use it for
more than a comparison.
<!-- /rust -->

## The date filter

A date filter at the top of the dashboard lets the visitor choose the days that every widget shows. The panel turns
it on and says how many of the last days it starts with:

```go
// admin/admin.go
package admin

import (
	"context"
	"fmt"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin. Its dashboard starts with the last 30 days.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:      "Admin",
		Path:      "/admin",
		Access:    func(r *web.Request) bool { return auth.Check(r) },
		Auth:      larakit.Auth[models.User](),
		Dates:     30,
		Dashboard: []*larakit.Widget{NewPosts()},
	}
}

// NewPosts counts the posts of the chosen days, and compares them with as many days before.
func NewPosts() *larakit.Widget {
	return larakit.Stats("new-posts", "New posts", func(ctx context.Context) ([]larakit.Stat, error) {
		d := larakit.Dates(ctx)
		now, err := postsIn(d).Count(ctx)
		if err != nil {
			return nil, err
		}
		before, err := postsIn(d.Previous()).Count(ctx)
		if err != nil {
			return nil, err
		}
		color := "success"
		if now < before {
			color = "danger"
		}
		note := fmt.Sprintf("%+d on the %d days before", now-before, len(d.Days()))
		return []larakit.Stat{{Label: "New posts", Value: now, Icon: "file", Note: note, Color: color}}, nil
	})
}

// postsIn finds the posts created in a range of days.
func postsIn(d larakit.DateRange) *model.Builder[models.Post] {
	return model.Query[models.Post]().Where("created_at", ">=", d.From).Where("created_at", "<", d.Until)
}
```

```rust
// src/admin.rs
use larakit::{DateRange, Panel, Stat, Widget, dates, stats};
use laravel::db::Builder;

use crate::models::{Post, User};

/// The admin panel at /admin. Its dashboard starts with the last 30 days.
pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .dates(30)
        .dashboard([new_posts()])
}

/// Counts the posts of the chosen days, and compares them with as many days before.
fn new_posts() -> Widget {
    stats("new-posts", "New posts", || async {
        let d = dates();
        let now = posts_in(d).count().await?;
        let before = posts_in(d.previous()).count().await?;
        let change = now as i64 - before as i64;
        Ok(vec![
            Stat::new("New posts", now)
                .icon("file")
                .note(format!("{change:+} on the {} days before", d.days().len()))
                .color(if now < before { "danger" } else { "success" }),
        ])
    })
}

/// The posts created in a range of days.
fn posts_in(d: DateRange) -> Builder<Post> {
    Post::query()
        .filter(Post::created_at.ge(d.from()))
        .filter(Post::created_at.lt(d.until()))
}
```

The dashboard's heading gets a date filter, set to "Last 30 days". It also offers shorter ranges, this month, this
year, and "Custom" with two dates to pick. The widget shows the new posts of those days, with "+4 on the 30 days
before" in green under the number. When the visitor picks other days, every widget loads again for them. The choice
is kept for the browser tab, so it is still there when they come back to the dashboard.

The number of days is from 1 to 366; 0, the default, is no date filter. Each widget decides whether it uses the
dates.
<!-- go -->
It reads them with `larakit.Dates(ctx)`, which gives the last 7 days on a dashboard without a date filter.

| Field or method of `DateRange` | What it is |
|---|---|
| `From` | The start of the first day |
| `Until` | The start of the day after the last one, so compare with `<` |
| `Days()` | Each day, oldest first, at midnight |
| `Previous()` | The range of the same length right before this one, to compare with |
<!-- /go -->
<!-- rust -->
It reads them with `larakit::dates()`, which gives the last 7 days on a dashboard without a date filter.

| Method of `DateRange` | What it is |
|---|---|
| `.from()` | The start of the first day |
| `.until()` | The start of the day after the last one, so compare with `lt` |
| `.days()` | Each day, oldest first, as a `Vec<Date>` |
| `.previous()` | The range of the same length right before this one, to compare with |

`dates()` works in the widget's own task. A task that the widget spawns gets the last 7 days, so read the range
first and pass it along.
<!-- /rust -->

Days start at midnight UTC, and the first and the last day both count. The browser asks each widget with
`?from=2026-01-01&to=2026-01-31`. A wrong date, a first day after the last, or more than 10 years answers 422 before
your function runs.
