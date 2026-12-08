---
title: Charts
description: Bars, lines and slices, with one or several values for each label.
---

# Charts

A chart takes a list of points. A point is one bar, one point of a line or one slice, with a label, a value and,
when you like, an address that a click on it opens. This doughnut shows a shop's orders by status:

```go
// admin/orders_by_status.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// OrdersByStatus splits the orders by their status. A click on a slice opens those orders.
func OrdersByStatus() *larakit.Widget {
	return larakit.DoughnutChart("orders-by-status", "Orders by status", func(ctx context.Context) ([]larakit.Point, error) {
		var points []larakit.Point
		for _, status := range []string{"pending", "paid", "shipped", "cancelled"} {
			n, err := model.Query[models.Order]().WhereEq("status", status).Count(ctx)
			if err != nil {
				return nil, err
			}
			points = append(points, larakit.Point{Label: status, Value: float64(n), Href: "orders?filter.status=" + status})
		}
		return points, nil
	})
}
```

```rust
// src/admin/orders_by_status.rs
use larakit::{Point, Widget, doughnut_chart};

use crate::models::Order;

/// Splits the orders by their status. A click on a slice opens those orders.
pub fn widget() -> Widget {
    doughnut_chart("orders-by-status", "Orders by status", || async {
        let mut points = Vec::new();
        for status in ["pending", "paid", "shipped", "cancelled"] {
            let n = Order::query().filter(Order::status.eq(status)).count().await?;
            points.push(Point::new(status, n).href(format!("orders?filter.status={status}")));
        }
        Ok(points)
    })
}
```

The doughnut shows the total in its middle and a legend. Under every chart but a bar chart, a table lists each label
and value, for screen readers and for exact numbers. A doughnut or pie can't have values below zero. Past 4 slices,
the smallest are shown together as "Other", and the table still lists each one. A value that is not a finite number
(NaN or infinity) makes the widget fail. A chart without points, or a doughnut whose values add up to 0, shows "No
data" in its place.

## Several values for each label

A series chart shows up to 4 values for each label, each in its own color with a legend: drafts and published posts
on each day, or this year's sales next to last year's. The function returns the labels and the series, and each
series has one value for each label, in the same order.

This column chart shows the drafts and the published posts written on each day of the
[date filter](filters.md#the-date-filter):

```go
// admin/posts_per_day.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// PostsPerDay shows the drafts and the published posts written on each day the dashboard shows.
func PostsPerDay() *larakit.Widget {
	return larakit.ColumnSeries("posts-per-day", "Posts per day", func(ctx context.Context) ([]string, []larakit.Series, error) {
		days := larakit.Dates(ctx).Days()
		labels := make([]string, len(days))
		drafts := larakit.Series{Label: "Drafts", Values: make([]float64, len(days))}
		published := larakit.Series{Label: "Published", Values: make([]float64, len(days))}
		for i, day := range days {
			labels[i] = day.Format("Jan 2")
			next := day.AddDate(0, 0, 1)
			onDay := func(status string) (float64, error) {
				n, err := model.Query[models.Post]().WhereEq("status", status).
					Where("created_at", ">=", day).Where("created_at", "<", next).Count(ctx)
				return float64(n), err
			}
			var err error
			if drafts.Values[i], err = onDay("draft"); err != nil {
				return nil, nil, err
			}
			if published.Values[i], err = onDay("published"); err != nil {
				return nil, nil, err
			}
		}
		return labels, []larakit.Series{drafts, published}, nil
	}).Wide()
}
```

```rust
// src/admin/posts_per_day.rs
use larakit::{Series, Widget, column_series, dates};
use laravel::time::civil::Date;
use laravel::time::tz::TimeZone;
use laravel::time::{Timestamp, ToSpan};

use crate::models::Post;

/// Shows the drafts and the published posts written on each day the dashboard shows.
pub fn widget() -> Widget {
    column_series("posts-per-day", "Posts per day", || async {
        let (mut labels, mut drafts, mut published) = (Vec::new(), Vec::new(), Vec::new());
        for day in dates().days() {
            let (from, until) = (midnight(day), midnight(day + 1.day()));
            let on = |status: &'static str| {
                Post::query()
                    .filter(Post::status.eq(status))
                    .filter(Post::created_at.ge(from))
                    .filter(Post::created_at.lt(until))
            };
            labels.push(day.strftime("%b %-d").to_string());
            drafts.push(on("draft").count().await?);
            published.push(on("published").count().await?);
        }
        Ok((
            labels,
            vec![Series::new("Drafts", drafts), Series::new("Published", published)],
        ))
    })
    .wide()
}

/// The start of a day, in UTC as the dashboard's days are.
fn midnight(day: Date) -> Timestamp {
    day.to_zoned_datetime(TimeZone::UTC)
        .expect("UTC has every midnight")
        .timestamp()
}
```

<!-- go -->
A `Series` can also choose its own `Color` (a tone), and for lines and areas `Fill` the area under it and `Smooth`
its curve. Series with the same `Stack` name are drawn on top of each other.
<!-- /go -->
<!-- rust -->
`.stacked(true)` on the widget draws the series on top of each other.
<!-- /rust -->
More than 4 series, or a series with another number of values than there are labels, makes the widget fail.
