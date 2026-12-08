---
title: Stats
description: A row of numbers on the dashboard.
---

# Stats

A stats widget shows a row of numbers. This one counts the posts and the drafts, and shows the running Larakit
version:

```go
// admin/overview.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Overview counts the posts and the drafts, and shows the running Larakit.
func Overview() *larakit.Widget {
	return larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
		posts, err := model.Query[models.Post]().Count(ctx)
		if err != nil {
			return nil, err
		}
		drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
		if err != nil {
			return nil, err
		}
		return []larakit.Stat{
			{Label: "Posts", Value: posts, Icon: "file", Href: "posts"},
			{Label: "Drafts", Value: drafts, Icon: "edit", Href: "posts?filter.status=draft", Color: "warning", Note: "waiting to be published"},
			{Label: "Larakit", Value: larakit.Version(), Icon: "package"},
		}, nil
	}).Wide()
}
```

```rust
// src/admin/overview.rs
use larakit::{Stat, Widget, stats};

use crate::models::Post;

/// Counts the posts and the drafts, and shows the running Larakit.
pub fn widget() -> Widget {
    stats("overview", "Overview", || async {
        let posts = Post::query().count().await?;
        let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
        Ok(vec![
            Stat::new("Posts", posts).icon("file").href("posts"),
            Stat::new("Drafts", drafts)
                .icon("edit")
                .href("posts?filter.status=draft")
                .color("warning")
                .note("waiting to be published"),
            Stat::new("Larakit", larakit::version()).icon("package"),
        ])
    })
    .wide()
}
```

The drafts' note shows in yellow, and a click on their number opens the posts screen with the drafts filter on. A
number is formatted in the visitor's language, and shortened when it is large (12.3K); the full number shows on hover.

<!-- go -->
| Field of `Stat` | What it does |
|---|---|
| `Label` | The text above the number |
| `Value` | A number, or text such as `larakit.Version()` |
| `Icon` | An icon beside the label, such as `file` or `users` |
| `Note` | Small text under the value |
| `Color` | Colors the note and the trend line: `gray`, `primary`, `info`, `success`, `warning` or `danger` |
| `Chart` | A small trend line under the number, oldest value first |
| `Screen` | The screen the number links to, by its name |
| `Href` | Where the number links to instead, such as `posts?filter.status=draft`; see [Links](overview.md#links-into-tables) |
<!-- /go -->
<!-- rust -->
| Method of `Stat` | What it does |
|---|---|
| `Stat::new(label, value)` | The text above the number, and the number, or text such as `larakit::version()` |
| `.icon(name)` | An icon beside the label, such as `file` or `users` |
| `.note(text)` | Small text under the value |
| `.color(tone)` | Colors the note and the trend line: `gray`, `primary`, `info`, `success`, `warning` or `danger` |
| `.chart(values)` | A small trend line under the number, oldest value first |
| `.screen(name)` | The screen the number links to, by its name |
| `.href(address)` | Where the number links to instead, such as `posts?filter.status=draft`; see [Links](overview.md#links-into-tables) |
<!-- /rust -->

Another color, or a trend value that is not a finite number, makes the widget fail with a message that names the
stat. There is no field for the change since the previous period: work it out with the
[date filter](filters.md#the-date-filter) and put it in the note, as the example there does.
