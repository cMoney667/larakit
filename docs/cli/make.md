---
title: larakit make
description: Write a starting resource, page or widget, and add someone who signs in.
---

# larakit make

## make

```bash
npx larakit make resource <Name> [--lang go|rust] [--force] [--dry-run]
npx larakit make page <Name> [--lang go|rust] [--force] [--dry-run]
npx larakit make page <Name> --resource <resource> --type list|create|edit|view [--lang go|rust] [--force] [--dry-run]
npx larakit make widget <Name> [--lang go|rust] [--force] [--dry-run] [--stats]
```

Writes the files to start from. The name may be `Post`, `BlogPost`, `blog-post` or `blog post`; the address and the
title come from it (`blog-post`, "Blog Post").

A page and a widget are drawn by a React component of your own, so the command writes two files: the server's and
the component's.

<!-- go -->
The server file is `admin/<snake>.go` in package `admin`, such as `admin/blog_post.go`:

| Kind | What the server file has | The component |
|---|---|---|
| `resource` | `func BlogPost() *larakit.Resource[models.BlogPost]`: a table with an `id` and a `name` column, sorted by `-id`. The model is `models.BlogPost` of your application | None |
| `page` | `func BlogPost() *larakit.Page`: a page at `/admin/blog-post` with `Component("pages/BlogPost")`, a `Load` function that sends a message, and a "Say hello" call | `resources/js/larakit/components/pages/BlogPost.tsx` shows the message and a button that runs the call |
| `widget` | `func BlogPost() *larakit.Widget`: a `ComponentWidget` that sends `{"value": 0}` | `resources/js/larakit/components/widgets/BlogPost.tsx` shows the value |
| `widget --stats` | `func BlogPost() *larakit.Widget`: a stats widget with one number to replace, drawn by Larakit | None |

In the `admin/admin.go` that `larakit install` made, the command adds a resource to `Screens`, a page to `Pages` and
a widget to `Dashboard`. For a panel file that `install` didn't make, it prints the line to add.
<!-- /go -->
<!-- rust -->
The server file is `src/admin/<snake>.rs`, such as `src/admin/blog_post.rs`:

| Kind | What the server file has | The component |
|---|---|---|
| `resource` | `pub fn resource() -> Resource<BlogPost>`: a table with an `id` column, sortable with `.sortable(BlogPost::id)`. The model is `crate::models::BlogPost` of your application, with an `id` field | None |
| `page` | `pub fn page() -> Page`: a page at `/admin/blog-post` with `.component("pages/BlogPost")`, a `.load(...)` that sends a message, and a "Say hello" call | `resources/js/larakit/components/pages/BlogPost.tsx` shows the message and a button that runs the call |
| `widget` | `pub fn widget() -> Widget`: a `component_widget` that sends `{"value": 0}` | `resources/js/larakit/components/widgets/BlogPost.tsx` shows the value |
| `widget --stats` | `pub fn widget() -> Widget`: a stats widget with one number to replace, drawn by Larakit | None |

In the `src/admin.rs` that `larakit install` made, the command adds the `mod blog_post;` line and registers a
resource with `.screen(blog_post::resource())`, a page with `.page(blog_post::page())` and a widget in
`.dashboard([...])`. For a panel file that `install` didn't make, it prints the lines to add.
<!-- /rust -->

The page's component gets the props of every [page of your own](../configuration/pages.md): `data`, what the server's load
function sent, and `run`, which runs one of the page's calls. The widget's component gets `data` and `reload`; see
[Dashboards](../widgets/custom.md#a-widget-drawn-by-your-own-component). Vite picks both up while `laravel dev` runs, so the
page shows in the menu and the widget on the dashboard after the server restarts.

`--dry-run` says which files it would write and where it would register them, and writes nothing. A file that exists
is kept: the command stops, unless you pass `--force` to write it again. Running the command again for a server file
that exists but is not registered yet registers it and keeps the file.

### A resource's own page

```bash
npx larakit make page Edit --resource orders --type edit
```

With `--resource` and `--type`, `make page` draws one of a resource's own pages, `list`, `create`, `edit` or `view`,
with a component of your own. It writes only `resources/js/larakit/components/orders/Edit.tsx`, which wraps
Larakit's page, and names it in the resource's server file:
<!-- go -->
`PageComponent("edit", "orders/Edit")` right after `larakit.For[...](...)` in `admin/orders.go`.
<!-- /go -->
<!-- rust -->
`.page_component("edit", "orders/Edit")` right after `Resource::new(...)` in `src/admin/orders.rs`.
<!-- /rust -->
[Resources](../resources/pages.md#drawing-a-resources-pages-yourself) shows what the component gets.

Run `make resource` first: without the resource's server file the command stops. When it can't find the resource
in the file, it prints the line to add. Running it again says the page is already named; to give the page another
component, pass `--force`, which replaces the name. An existing `.tsx` is kept unless you pass `--force`.
`--dry-run` writes nothing.

## make user

```bash
npx larakit make user [--name Ada] [--email ada@example.com] [--password ...] [--lang go|rust]
```

Adds someone who signs in to a panel with its own [sign-in page](../configuration/sign-in.md). It asks for the
name, the email and the password, the password hidden, unless you pass them. The email must be free, and the password
at least 8 characters long. The password is hashed the way your application hashes passwords.

`--password` stays in your shell's history, so leave it out and type the password when asked, or set
`LARAKIT_USER_PASSWORD`. The command passes the password to the application in that variable, never as an argument.

It runs the panel's own command in your application, which you can also run yourself:

<!-- go -->
```bash
go run . larakit:user
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:user
```
<!-- /rust -->

It prints the new user's id. With roles on, add that id to the super admins to let them do everything. When another
account has the email, it stops and prints that account's id.
