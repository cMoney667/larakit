---
title: Custom pages
description: Add a page of your own to the panel's menu, with data from your server and a component that draws it.
---

# Custom pages

A custom page is an entry in the menu that shows whatever you draw: a report, a settings screen, a tool. Your server
code loads its data each time the page opens, and a small React component in plain JavaScript draws it. Larakit draws
the title, the loading state and errors around it, and checks who may open it.

A page belongs to a [plugin](../plugins.md), because the plugin is what brings browser code into the panel. The plugin
can live inside your application; it does not have to be a package of its own.

## Start one

The quickest way is to let the command make a plugin with an example page, and change it:

```bash
npx larakit plugin new reports --lang go
```

That creates `larakit-reports` with a column, a field, a widget and a page; delete what you don't need.
[The command line](../cli.md#plugin-new) has the options. The rest of this page builds a page by hand, inside the
application.

## A page by hand

A plugin with one page has three parts: its `larakit.json`, a script, and the server code. Here is a page that counts
the blog's posts, in a `reports` folder of the application.

### `larakit.json`

The manifest names the plugin and lists its pages. Every name in `pages` needs a page in the server code and a
component in the script.

```json
{
  "id": "reports",
  "name": "Reports",
  "version": "1.0.0",
  "protocol": 1,
  "languages": ["go", "rust"],
  "script": "plugin.js",
  "pages": ["posts"]
}
```

### `assets/plugin.js`

The script is a JavaScript module with no build step. Its default export is called once, with the panel's `React`
and a `page` function that adds a page component.

```js
export default function ({ React, page }) {
  const h = React.createElement;
  page('posts', ({ data, reload }) => h('div', null,
    h('p', null, `${data.drafts} drafts, ${data.published} published.`),
    h('button', { className: 'btn', onClick: reload }, 'Count again')));
}
```

The component gets:

| Name | What it is |
|---|---|
| `data` | What the server code answered, a JSON object |
| `reload()` | Loads `data` again |
| `path` | The rest of the address after the page, such as `42` in `#/reports/posts/42`. Empty without one |
| `href(path)` | A link to the page with that path, such as `href('42')`. `href()` is the page's own address |

The page lives at `#/{plugin}/{page}`, here `#/reports/posts`. The component starts anew when the path changes.
`path` is as it is in the address, so encode what you put in.

### The server code

`NewPage` in Go and `Page::new` in Rust take the page's name from `larakit.json`, a label for the menu and a function
that loads its data. That function runs each time the page is opened, and on `reload()`.

```go
// Package reports adds a page about posts to the panel.
package reports

import (
	"context"
	"embed"
	"io/fs"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"

	"app/models"
)

//go:embed larakit.json
var manifest []byte

//go:embed assets
var assets embed.FS

func Plugin() *larakit.Plugin {
	files, err := fs.Sub(assets, "assets")
	if err != nil {
		panic(err)
	}
	return &larakit.Plugin{
		Manifest: manifest,
		Files:    files,
		Pages: []*larakit.Page{
			larakit.NewPage("posts", "Post report", func(ctx context.Context) (map[string]any, error) {
				drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
				if err != nil {
					return nil, err
				}
				published, err := model.Query[models.Post]().WhereEq("status", "published").Count(ctx)
				return map[string]any{"drafts": drafts, "published": published}, err
			}).Icon("chart").Group("Blog").Allow(func(ctx context.Context) bool {
				return auth.ID(ctx) == "1"
			}),
		},
	}
}
```

```rust
use larakit::{Page, Plugin};
use serde_json::json;

use crate::models::Post;

pub fn plugin() -> Plugin {
    Plugin::new(include_str!("larakit.json"))
        .files(laravel::embed!("src/reports/assets"))
        .page(
            Page::new("posts", "Post report", || async {
                let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
                let published = Post::query().filter(Post::status.eq("published")).count().await?;
                Ok(json!({ "drafts": drafts, "published": published }))
            })
            .icon("chart")
            .group("Blog")
            .allow(|request| larakit::user_id(request) == Some("1")),
        )
}
```

The Rust code is in `src/reports/mod.rs`, next to `larakit.json` and `assets`. `include_str!` reads a path from the
source file's folder, and `laravel::embed!` a path from the crate's root. In Go, `Files` is the folder that holds the
files the manifest names. `languages` in `larakit.json` must list the language of your application.

| Go | Rust | What it does |
|---|---|---|
| `NewPage(name, label, load)` | `Page::new(name, label, load)` | The page. `name` is in `pages` of `larakit.json` |
| `.Icon(name)` | `.icon(name)` | Its icon in the menu. See [Navigation](navigation.md#icons) |
| `.Group(heading)` | `.group(heading)` | Puts it below a heading in the menu |
| `.Allow(check)` | `.allow(check)` | Who may open it. The default is everyone in the panel |

In Go, `load` gets the request's context, so it can ask who is signed in. In Rust, `load` takes no arguments; decide
who may open the page with `.allow(...)`.

### Add it to the panel

```go
Plugins: []*larakit.Plugin{reports.Plugin()},
```

```rust
.plugin(crate::reports::plugin())
```

The page is in the menu after the screens. With `.Group("Blog")` it sits under the same heading as the blog's
screens. See [Navigation](navigation.md#order) for the order of the menu.

## Who may open it

A page the visitor may not open is left out of the menu, and its data answers 403. Two things decide:

- `Allow` on the page.
- The permission `page.{plugin}/{page}`, here `page.reports/posts`, when the panel uses `Can` or roles. See
  [Permissions](../permissions.md).

Both must agree. The check covers the page and its data only. If the plugin adds routes of its own, such as for a
button that saves something, those routes must check for themselves.

## Asking the server more

A page often needs more than the data it opens with, such as a button that does something. The plugin can add routes
below `{path}/api/plugins/{id}`, and the script calls them with `api`, which sends the CSRF token. Only people allowed
into the panel can reach these routes. [Plugins](../plugins.md) explains routes, `api` and the rest of what a plugin
can bring.

## Testing it

```bash
npx larakit plugin test reports --skip go,rust
```

The command checks the manifest and that the script adds the page it lists, then draws the page in a real browser,
light and dark. A plugin inside your application has no `go.mod` or `Cargo.toml` of its own, so `--skip go,rust`
leaves out the Go and Rust steps; your application's own tests cover them. Give the command data to draw in
`larakit.test.json`, next to `larakit.json`:

```json
{
  "pages": {
    "posts": [{ "data": { "drafts": 3, "published": 12 }, "path": "" }]
  }
}
```

Call `Plugin().Check()` in a Go test, or `plugin().check()` in a Rust test, so the panel's own checks run on the plugin
too. [The command line](../cli.md#plugin-test) has the options.
