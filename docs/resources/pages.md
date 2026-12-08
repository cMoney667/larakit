---
title: A resource's own pages
description: Draw a resource's list, form or view page with your own React component, and give each record pages of its own.
---

# A resource's own pages

A resource's pages can be drawn by a component of your application, and each record can have pages of its own.

## Drawing a resource's pages yourself

A resource has four pages of its own: the list, the form that creates a record, the form that edits one, and the
view page. Any of them can be drawn by a React component of your application, which wraps Larakit's page and adds
what you need around it, such as a summary above an order's form or a button that ships it.

The command line writes the component and names it in the resource:

```bash
npx larakit make page Edit --resource orders --type edit
```

<!-- go -->
It writes `resources/js/larakit/components/orders/Edit.tsx` and adds `PageComponent("edit", "orders/Edit")` to the
resource in `admin/orders.go`, right after `larakit.For[...](...)`:

```go fragment
larakit.For[models.Order]("orders", "Orders").
	PageComponent("edit", "orders/Edit").
	Form(fill, larakit.TextInput("number", "Number"), larakit.TextInput("status", "Status"))
```

The pages are `list`, `create`, `edit` and `view`; `larakit.ResourcePages` lists them.
<!-- /go -->
<!-- rust -->
It writes `resources/js/larakit/components/orders/Edit.tsx` and adds `.page_component("edit", "orders/Edit")` to the
resource in `src/admin/orders.rs`, right after `Resource::new(...)`:

```rust fragment
Resource::new("orders", "Orders", Order::query)
    .page_component("edit", "orders/Edit")
    .form(fields, create, update)
```

The pages are `list`, `create`, `edit` and `view`; `larakit::RESOURCE_PAGES` lists them.
<!-- /rust -->

The component gets Larakit's own page as `Default` and draws it where it likes:

```tsx
// resources/js/larakit/components/orders/Edit.tsx
import type { ResourcePageProps } from '@larakit/react';

/** An order's edit page: a line above Larakit's form, and a Ship button below it. */
export default function Edit({ id, Default, run }: ResourcePageProps) {
    return (
        <div className="space-y-4">
            <p className="muted text-sm">Order {id}</p>
            <Default />
            <button type="button" className="btn" onClick={() => run('ship', id)}>
                Ship
            </button>
        </div>
    );
}
```

Open an order's edit page, `/admin/orders/7/edit`. It shows "Order 7", then Larakit's form with its heading and Save
button, then the Ship button, which runs the resource's `ship` action on order 7. The form saves, shows its errors and
keeps to the resource's rules as always: the addresses are Larakit's, and only the drawing is yours. `Default` on an
edit or view page includes the record's [relation managers](relation-managers.md).

A create, edit or view page drawn by your component is always a page of its own, also when the panel's forms open in
a dialog or a drawer. The list's buttons still go to the record's address, such as `/admin/orders/7/edit`, and that
address draws your component as a page. The pages you don't draw keep opening as dialogs or drawers.

### The component's props

`ResourcePageProps` from `@larakit/react` types what the component gets:

| Prop | What it is |
|---|---|
| `Default` | Larakit's own page: the list with its table, search and filters, or the record's form or view with its heading |
| `page` | Which page this is: `list`, `create`, `edit` or `view` |
| `id` | The record's id on the edit and view pages, `null` on the others |
| `record` | The record on the edit and view pages, with its values and what the visitor may do with it |
| `screen` | The resource's definition: its columns, fields, actions and the rest |
| `table`, `query` | The list's rows and totals, and its search, sort, filters and page |
| `errors` | The field errors after a save that failed |
| `run(action, id?)` | Runs one of the resource's actions: a record's action when `id` is given, a header action otherwise. It asks to confirm and shows the action's form when the action has them, shows the message and loads the page again |
| `reload()` | Loads the page's props again |
| `href(to?)` | An address of the resource: `href()` is the list, `href('/7/edit')` a record's form |
| `path` | Where the panel lives, such as `/admin` |

### Larakit's building blocks

To lay the page out your own way instead of wrapping `Default`, `@larakit/react` exports the parts Larakit draws it
with: `ResourceTable` is the list, `RecordForm` the form or view of a record, and `InfolistView` an
[infolist](../infolists/overview.md). `PageHeader`, `Breadcrumb`, `Table`, `Filters`, `Form`, `Section` and `ActionButton` are
there too. A table of related records on such a page can be drawn with `ResourceTable`.

```tsx
// resources/js/larakit/components/orders/View.tsx
import { InfolistView, PageHeader, RecordForm, type ResourcePageProps } from '@larakit/react';

/** An order's view page: its infolist on the left, its form, read-only, on the right. */
export default function View({ id, screen, record, href }: ResourcePageProps) {
    if (id === null) return null;
    return (
        <div className="space-y-4">
            <PageHeader title={`Order ${id}`} />
            <div className="grid gap-4 lg:grid-cols-2">
                {screen.infolist && <InfolistView resource={screen} infolist={screen.infolist} data={record?.values ?? {}} />}
                <RecordForm resource={screen} layout="page" id={id} view close={() => { location.href = href(); }} />
            </div>
        </div>
    );
}
```

They take the page's own `screen`. `ResourceTable` takes `resource={screen}` and, as `form`, how a record opens:
`dialog` (the default), `drawer` or `page`.

### Checked when the app starts

The panel checks the names when the app starts and stops with a message when something is wrong:

- The page is one of `list`, `create`, `edit` and `view`.
- The component has a name, and the name is a path in `resources/js/larakit/components`, such as `orders/Edit`.
<!-- go -->
- A component for the `view` page needs a viewable resource: mark it with `Viewable`.
<!-- /go -->
<!-- rust -->
- A component for the `view` page needs a viewable resource: mark it with `viewable`.
<!-- /rust -->

When the component's file is missing, the page shows a red box that names it, and `npx larakit doctor` says which
page of which resource it draws.

## Pages of a record

A screen can give each record pages of its own, built the same way as a page of the panel: a heading, a line of text,
buttons and widgets. Here each post has a "History" page:

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.Text("title", "Title")).
		RecordPages(History())
}

// History is a page of each post.
func History() *larakit.Page {
	return larakit.NewPage("history", "History").
		Icon("clock").
		Widgets(larakit.Stats("about", "About", func(ctx context.Context) ([]larakit.Stat, error) {
			p := larakit.Record[models.Post](ctx)
			return []larakit.Stat{
				{Label: "Status", Value: p.Status},
				{Label: "Created", Value: p.CreatedAt.Format("2 Jan 2006")},
			}, nil
		})).
		Actions(larakit.HeaderAction("remind", "Remind the author", func(ctx context.Context) (string, error) {
			p := larakit.Record[models.Post](ctx)
			return "Reminded the author of " + p.Title + ".", nil
		}))
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel, Resource, Stat, stats, text};

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).screen(posts())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([text("title", "Title", |p: &Post| p.title.clone())])
        .record_pages([history()])
}

/// A page of each post.
pub fn history() -> Page {
    Page::new("history", "History")
        .icon("clock")
        .widgets([stats("about", "About", || async {
            let post = larakit::record::<Post>()?;
            Ok(vec![
                Stat::new("Status", post.status),
                Stat::new("Created", post.created_at.strftime("%-d %b %Y").to_string()),
            ])
        })])
        .actions([Action::new("remind", "Remind the author", |_: ()| async {
            let post = larakit::record::<Post>()?;
            Ok(format!("Reminded the author of {}.", post.title))
        })])
}
```

Each row of the posts table has "History" in its ⋮ menu. It opens `/admin/posts/7/history` for post 7, with the
post's status and date, and a "Remind the author" button.

The widgets and buttons read the record with <!-- go -->`larakit.Record`<!-- /go --><!-- rust -->`larakit::record`<!-- /rust -->. The
record is the one the address names, read as the screen reads it, so a visitor who can't see the record gets a 404.
<!-- go -->
Outside a page of a record, `Record` is nil. That includes the `Authorize` check on a button, which runs without a
record when the panel lists the buttons.
<!-- /go -->
<!-- rust -->
Outside a page of a record, `record` is a 404. That includes the `authorize` check on a button, which runs without a
record when the panel lists the buttons.
<!-- /rust -->

A page of a record has no form, and its name can't be `edit` or `new`. The visitor needs to see the screen, and the
permission `{screen}.page.{name}`, here `posts.page.history`. Each button has one too:
`posts.page.history.action.remind`.
