<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img alt="Larakit" src="docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>Admin panels for Laravel.</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="Try the live demo" src="docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="docs/README.md"><img alt="Read the docs" src="docs/images/docs-button.svg" height="52"></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/larakit"><img alt="npm" src="https://img.shields.io/npm/v/larakit?label=npm"></a>
  <a href="https://crates.io/crates/larakit"><img alt="crates.io" src="https://img.shields.io/crates/v/larakit"></a>
  <a href="https://pkg.go.dev/github.com/larakitdev/larakit-go"><img alt="Go Reference" src="https://pkg.go.dev/badge/github.com/larakitdev/larakit-go.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

Describe your screens in your project's language: tables, forms, actions and dashboards. Larakit serves them
with a polished React UI that is built into the package, so your project needs no Node and no build step.
Every language speaks one JSON protocol, so each gets the same UI, the same themes and the same plugins.
Today that is [Laravel Go](https://laravel.com/go) and [Laravel Rust](https://laravel.com/rust).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img alt="A Larakit dashboard with stats, a line chart, bars, columns and a doughnut" src="docs/images/dashboard.png">
</picture>

> [!NOTE]
> Larakit is in beta. It is tested and used, but until 1.0 a minor version may still change the API.
> The [changelog](CHANGELOG.md) says what changed.

## Contents

- [Install](#install)
- [Your first screen](#your-first-screen)
- [A dashboard](#a-dashboard)
- [What's inside](#whats-inside)
- [Looks and layout](#looks-and-layout)
- [Permissions](#permissions)
- [Plugins](#plugins)
- [Large tables](#large-tables)
- [Demo](#demo)
- [Requirements](#requirements)
- [This repository](#this-repository)

## Install

In a Laravel Go or Laravel Rust project:

```bash
npx larakit install
```

`pnpm dlx larakit install` and `bunx larakit install` work too. The command finds out which language the project
uses, asks for the panel's address (`/admin` by default) and whether to keep roles in the database, then shows every
file it will change and asks before it changes them. It:

- writes the panel to `admin/admin.go` (Go) or `src/admin.rs` (Rust),
- registers it with one line in your application,
- adds the crate to `Cargo.toml` (Rust); in Go, `go mod tidy` fetches the module.

Then it tells you what to run next: `go mod tidy` and `go run . migrate` in Go, `cargo run -- migrate` in Rust.
The new panel lets in people who are logged in. Its user menu shows who they are and has "Log out".
Open `/admin` and you'll see an empty panel, ready for screens.

## Your first screen

A screen shows the records of one model in a table, with a form to create and change them.
This one lists blog posts, with search, sorting, two filters, a form and a "Publish" action.

<details open>
<summary><b>Go</b></summary>

```go
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").GloballySearchable().
		Columns(
			larakit.Text("title", "Title").Sortable().Searchable(),
			larakit.Text("user.name", "Author"),
			larakit.Badge("status", "Status").Colors(map[string]string{"draft": "warning", "published": "success"}),
			larakit.Text("created_at", "Created").DateTime().Sortable(),
		).
		DefaultSort("-created_at").
		Filters(
			larakit.SelectFilter[models.Post]("status", "Status",
				larakit.Choice{Value: "draft", Label: "Draft"}, larakit.Choice{Value: "published", Label: "Published"}),
			larakit.DateFilter[models.Post]("created_at", "Created"),
		).
		Form(func(in models.PostInput, p *models.Post) { p.Title, p.Status = in.Title, in.Status },
			larakit.TextInput("title", "Title").Required(),
			larakit.Select("status", "Status", "draft", "published").Default("draft").Required(),
		).
		Actions(
			action.New("publish", "Publish", func(ctx context.Context, p *models.Post) (string, error) {
				p.Status = "published"
				return "Published.", model.Save(ctx, p)
			}).Icon("send").Authorize(func(_ context.Context, p *models.Post) bool { return p.Status == "draft" }),
		)
}
```

Add it to the panel in `admin/admin.go`: `Screens: []larakit.Screen{Posts()}`. `PostInput` is your
validated input, with a `Rules()` method as usual in Laravel Go.

</details>

<details open>
<summary><b>Rust</b></summary>

```rust
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .globally_searchable()
        .columns([
            text("title", "Title", |p: &Post| p.title.clone())
                .sortable(Post::title)
                .searchable(Post::title),
            badge("status", "Status", |p: &Post| p.status.clone())
                .colors([("draft", "warning"), ("published", "success")]),
            text("created_at", "Created", |p: &Post| p.created_at.to_string())
                .date_time()
                .sortable(Post::created_at),
        ])
        .default_sort("-created_at")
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
            date_filter("created_at", "Created", Post::created_at),
        ])
        .form(
            items![
                text_input("title", "Title", |p: &Post| p.title.clone()).required(),
                select("status", "Status", &["draft", "published"], |p: &Post| p
                    .status
                    .clone())
                .default_value("draft"),
            ],
            |input: PostInput| async move {
                create!(Post {
                    title: input.title,
                    status: input.status
                })
                .await
            },
            |mut post: Post, input: PostInput| async move {
                update!(post {
                    title: input.title,
                    status: input.status
                })
                .await?;
                Ok(post)
            },
        )
        .actions([
            Action::new("publish", "Publish", |mut post: Post| async move {
                update!(post {
                    status: "published".to_string()
                })
                .await?;
                Ok("Published.".to_string())
            })
            .icon("send")
            .authorize(|_, post: &Post| post.status == "draft"),
        ])
}
```

Add it to the panel in `src/admin.rs` with `.screen(posts())`. `PostInput` is a `#[laravel::input]` struct
with its validation rules.

</details>

Both examples are compiled and checked by the test suites, so they keep working.

<img alt="The orders table of the demo shop" src="docs/images/table.png">

## A dashboard

The dashboard is the panel's first page. Each widget loads on its own, so a slow one never holds up the others.
Bars, slices and rows can link to the records behind them.

<details open>
<summary><b>Go</b></summary>

```go
Dashboard: []*larakit.Widget{
	larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
		posts, err := model.Query[models.Post]().Count(ctx)
		return []larakit.Stat{{Label: "Posts", Value: posts, Icon: "file", Screen: "posts"}}, err
	}).Wide(),
	larakit.BarChart("by-status", "Posts by status", func(ctx context.Context) ([]larakit.Point, error) {
		var points []larakit.Point
		for _, status := range []string{"draft", "published"} {
			n, err := model.Query[models.Post]().WhereEq("status", status).Count(ctx)
			if err != nil {
				return nil, err
			}
			points = append(points, larakit.Point{Label: status, Value: float64(n), Href: "posts?filter.status=" + status})
		}
		return points, nil
	}),
	larakit.List("latest", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.OrderByDesc("created_at")
	}, larakit.Text("title", "Title")).Screen("posts").Link("View all", "posts"),
},
```

</details>

<details>
<summary><b>Rust</b></summary>

```rust
.dashboard([
    stats("overview", "Overview", || async {
        let posts = Post::query().count().await?;
        Ok(vec![Stat::new("Posts", posts).icon("file").screen("posts")])
    })
    .wide(),
    bar_chart("by-status", "Posts by status", || async {
        let mut points = Vec::new();
        for status in ["draft", "published"] {
            let n = Post::query()
                .filter(Post::status.eq(status))
                .count()
                .await?;
            points.push(Point::new(status, n).href(format!("posts?filter.status={status}")));
        }
        Ok(points)
    }),
    list(
        "latest",
        "Latest posts",
        5,
        || Post::query().order_by(Post::created_at.desc()),
        [text("title", "Title", |p: &Post| p.title.clone())],
    )
    .screen("posts")
    .link("View all", "posts"),
])
```

</details>

Widgets: `Stats` (with icons, colors and small trend lines), `BarChart`, `LineChart`, `ColumnChart`, `DoughnutChart`,
series of up to four values, `List`, and widgets of your own from plugins. `Dates: 30` adds a date filter that
every widget can read. An address such as `#/orders?filter.status=cancelled&sort=-total` opens a table already
filtered and sorted, so any number can lead to the records behind it.

## What's inside

- **Tables:** search, sorting, filters, pages, columns people may hide, a click on a row to open it, bulk actions,
  a view page and delete. On a phone, each record becomes a card.
- **Columns:** text, money, numbers, dates ("3 hours ago" too), badges, yes/no, images, colors, descriptions under
  a value, copy buttons and related values such as `user.name`.
- **Forms:** text, numbers, passwords, masks, selects with search, many-to-many and "create new", checkboxes,
  toggles, radios, toggle buttons, a calendar for dates and times, file and image uploads, sections, fieldsets,
  tabs and grids, fields that show or are required only when another field says so, and "create & create another".
- **Where forms open:** in a dialog, in a drawer, or on pages of their own with addresses you can share
  (`#/orders/7/edit`). Two people editing one record never overwrite each other. A visitor whose session ended
  signs in again in another tab without losing what they typed.
- **Actions:** for one record, for many, or above the table, with a confirmation or a small form of their own.
  Every button can be text, an icon or both, in the row or in its ⋮ menu, in the color you choose.
- **Global search:** a box at the top, with ⌘K or Ctrl+K, finds records of every screen you mark as globally searchable.
- **Dashboards:** stats, five kinds of charts, lists, links to the records behind them, and a date filter.
- **Custom pages:** a page of your own in the menu, with a heading, buttons and widgets, or anything a plugin draws.
- **Topbar:** a user menu with "Log out", links, and a bell for notifications.
- **Safe by default:** CSRF, a strict Content Security Policy, `nosniff`, no framing, `no-store` for the API, and
  uploaded files that can't run. A panel without an access rule refuses to start.

<img alt="An edit form of the demo shop, with sections, a toggle and a file drop zone" src="docs/images/form.png">

## Looks and layout

Eight themes (`ink`, `petrol`, `cobalt`, `savanna`, `ocean`, `forest`, `mono`, `contrast`), light and dark mode,
your own colors, radius and fonts, and your own CSS. The menu can be at the side or on top, its groups can fold
away, and pages can be full width or narrow.

```go
Theme:  larakit.Theme{Preset: "ocean", Tokens: map[string]string{"primary": "#7c3aed"}},
Layout: larakit.Layout{Nav: "top", Form: "drawer", Groups: "collapsible"},
```

In Rust, `.theme(...)` and `.layout(...)` take the same settings.

## Permissions

`Access` decides who may enter the panel. Inside it, rules in code decide who may see a screen, a record, a widget
or run an action, such as `AllowView`, `AllowViewRecord`, `AllowUpdate` and `Authorize` on an action. `Can` answers
permissions by name, such as `posts.update`, in one place.

Roles can also be kept in the database: `npx larakit roles install` adds them, and `GiveRole` (Rust: `give_role`)
gives one. Roles have no screen yet, so give them in code, such as in a seeder.

Every check runs on the server, for every address. The UI only hides what the server refuses anyway.

## Plugins

A plugin brings columns, fields, widgets, pages, themes and routes, in one package for every language.

```bash
npx larakit plugin new acme-rating
npx larakit plugin test
```

The first command starts a plugin with an example of each part. The second checks it, also in a real browser.
The [protocol](protocol/README.md) explains what a plugin's browser code can use.

## Large tables

A table of a million records answers in tens of milliseconds, as long as the database helps:

- Give every sortable and filterable column an index, together with the key: `(title, id)`, `(status, id)`.
- Index foreign keys such as `user_id`.
- Search looks at every row. On PostgreSQL, a `pg_trgm` index on each searched column makes it fast, also for
  Turkish letters: `create index on posts using gin (title gin_trgm_ops)`.
- Searching or sorting by a related column, such as the author's name, is slower: up to a few seconds at a million rows.
- Count and sum in the database for dashboard widgets; don't load every record.

## Demo

Try it at **[demo.larakit.com](https://demo.larakit.com)**: press "Sign in", the login page fills in the demo account.
It is a coffee shop built with Larakit, with a year of made-up data: orders, products, brands, reviews, coupons, a
blog, customers and the team. To run it yourself, clone [larakitdev/demo](https://github.com/larakitdev/demo) and
run `./demo-run.sh`. The pictures in this README come
from it.

## Requirements

| | Version |
|---|---|
| Go | 1.27.4 or later (it fixes a crash in `net/http`, GO-2026-6859), with go.laravel.com v0.2 |
| Rust | 1.99 or later, with laravel-rust 0.2 |
| Databases | SQLite, PostgreSQL and MySQL, all tested |
| The `larakit` command | Node.js 20.11 or later, only on your machine, never in the project |

## This repository

| Folder | What it holds |
|---|---|
| [`go`](go) | The Go package, `github.com/larakitdev/larakit-go` |
| [`rust`](rust) | The Rust crate, `larakit` |
| [`ui`](ui) | The React UI, built into both packages |
| [`cli`](cli) | The `larakit` command and the plugin template |
| [`protocol`](protocol) | The JSON protocol, and the cases every backend must pass |
| [`plugins`](plugins) | Example plugins |

Larakit is made here. [larakit-go](https://github.com/larakitdev/larakit-go) and
[larakit-rust](https://github.com/larakitdev/larakit-rust) are read-only copies of `go` and `rust`, updated on every
push, so that each language has a repository of its own.

Run the tests with `go test ./...` in `go`, `cargo test` in `rust` and `npm test` in `cli`. Set
`LARAKIT_TEST_DATABASE_URL` to run them on PostgreSQL or MySQL. After changing the UI, `npm run build` in `ui`
builds it into both packages.

Issues and pull requests are welcome. For a larger change, please open an issue first, so we can agree on it.

## Security

Please report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## License

MIT. See [LICENSE](LICENSE).

Laravel is a trademark of Laravel Holdings Inc. Larakit is an independent project, not made by or affiliated
with Laravel.
