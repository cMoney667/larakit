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

Each kind has its folder, and nothing is added to the panel file: the command writes the list of what is in the
folders again, which the panel names once. See [larakit discover](discover.md).

<!-- go -->
A resource gets a folder of its own under `admin/resources/`, which is a package. The folder and the package are
named for the resource: its snake_case name without the underscores, so `BlogPost` is package `blogpost`:

```text
admin/
├── admin.go
├── discovered.go
├── pages/
├── resources/
│   └── blogpost/
│       ├── resource.go
│       └── table.go
└── widgets/
```

`resource.go` has `func Resource() *larakit.Resource[models.BlogPost]`: the screen `blog-post`, sorted by `-id`. Its
table's columns are in `table.go`: an `id` and a `name` column. The model is `models.BlogPost` of your application.

A page is one file of `admin/pages/`, in package `pages`, and a widget one file of `admin/widgets/`, in package
`widgets`, both named for the snake_case name, such as `admin/pages/blog_post.go`:

| Kind | What the server file has | The component |
|---|---|---|
| `page` | `func BlogPost() *larakit.Page`: a page at `/admin/blog-post` with `Component("pages/BlogPost")`, a `Load` function that sends a message, and a "Say hello" call | `resources/js/larakit/components/pages/BlogPost.tsx` shows the message and a button that runs the call |
| `widget` | `func BlogPost() *larakit.Widget`: a `ComponentWidget` that sends `{"value": 0}` | `resources/js/larakit/components/widgets/BlogPost.tsx` shows the value |
| `widget --stats` | `func BlogPost() *larakit.Widget`: a stats widget with one number to replace, drawn by Larakit | None |

Then it writes `admin/discovered.go` again, which lists `blogpost.Resource()` in `discoveredScreens()`, a page in
`discoveredPages()` and a widget in `discoveredWidgets()`. The panel that `larakit install` made names these three,
so it has the new resource, page or widget. A panel that `install` made before the list gets it, and for a panel file
that `install` didn't make, the command prints the lines to add.

A name that can't be a package is refused, with a name to use instead. That is a Go keyword, a name Go predeclares,
a name the panel's code uses, such as `models`, `pages` or `widgets`, or a package that `admin/admin.go` imports
already:

```text
Func can't be a Go resource: its package would be named func, a Go keyword. Pick another name, such as larakit make resource FuncItem.
```
<!-- /go -->
<!-- rust -->
A resource gets a folder of its own under `src/admin/resources/`, which is a module named for the resource's
snake_case name, such as `blog_post`:

```text
src/
├── admin.rs
└── admin/
    ├── discovered.rs
    ├── pages/
    │   └── mod.rs
    ├── resources/
    │   ├── mod.rs
    │   └── blog_post/
    │       ├── mod.rs
    │       └── table.rs
    └── widgets/
        └── mod.rs
```

`blog_post/mod.rs` has `pub fn resource() -> Resource<BlogPost>`: the screen `blog-post`. Its table's columns are in
`table.rs`: an `id` column, sortable with `.sortable(BlogPost::id)`. The model is `crate::models::BlogPost` of your
application, with an `id` field.

A page is one file of `src/admin/pages/` and a widget one file of `src/admin/widgets/`, named for the snake_case
name, such as `src/admin/pages/blog_post.rs`:

| Kind | What the server file has | The component |
|---|---|---|
| `page` | `pub fn page() -> Page`: a page at `/admin/blog-post` with `.component("pages/BlogPost")`, a `.load(...)` that sends a message, and a "Say hello" call | `resources/js/larakit/components/pages/BlogPost.tsx` shows the message and a button that runs the call |
| `widget` | `pub fn widget() -> Widget`: a `component_widget` that sends `{"value": 0}` | `resources/js/larakit/components/widgets/BlogPost.tsx` shows the value |
| `widget --stats` | `pub fn widget() -> Widget`: a stats widget with one number to replace, drawn by Larakit | None |

Then it writes the list again: the folder's `mod.rs`, with a `pub mod blog_post;` line for each module in it, and
`src/admin/discovered.rs`, which adds `.screen(resources::blog_post::resource())`, `.page(pages::blog_post::page())`
or `.widget(widgets::blog_post::widget())` to the panel. The panel that `larakit install` made calls it, with
`.discovered()`, so it has the new resource, page or widget. A panel that `install` made before the list gets it, and
for a panel file that `install` didn't make, the command prints the lines to add.

A name that can't be a module is refused, with a name to use instead. That is a Rust keyword, or for a resource the
name of a crate the code uses, such as `std` or `larakit`:

```text
Type can't be a Rust resource: its module would be named type, a Rust keyword. Pick another name, such as larakit make resource TypeItem.
```
<!-- /rust -->

A resource has no form file yet: add the form to the resource yourself, as [Forms](../forms/overview.md) shows.

The page's component gets the props of every [page of your own](../configuration/pages.md): `data`, what the server's load
function sent, and `run`, which runs one of the page's calls. The widget's component gets `data` and `reload`; see
[Dashboards](../widgets/custom.md#a-widget-drawn-by-your-own-component). Vite picks both up while `laravel dev` runs, so the
page shows in the menu and the widget on the dashboard after the server restarts.

`--dry-run` says which files it would write and list, and writes nothing. A file that exists is kept: the command
stops, unless you pass `--force` to write it again. Running the command again for a server file that is there, with
its function, keeps the file and only writes the list again.

### A resource made in one file

Before 0.6.0, `make resource` wrote a resource in one file, such as
<!-- go -->
`admin/blog_post.go`.
<!-- /go -->
<!-- rust -->
`src/admin/blog_post.rs`.
<!-- /rust -->
Such a resource keeps working where it is, registered by hand in the panel file: the list doesn't have it.
`make resource` for its name only registers it in the panel and writes no folder, and `make page --resource` names
the page's component in that file (see below). Pages and widgets made in one file before, such as
<!-- go -->
`admin/blog_post.go`,
<!-- /go -->
<!-- rust -->
`src/admin/blog_post.rs`,
<!-- /rust -->
keep working the same way.

### A resource's own page

```bash
npx larakit make page Edit --resource orders --type edit
```

With `--resource` and `--type`, `make page` draws one of a resource's own pages, `list`, `create`, `edit` or `view`,
with a component of your own. It writes the component, `resources/js/larakit/components/orders/Edit.tsx`, which wraps
Larakit's page, and the page in the resource's folder:

<!-- go -->
```text
admin/resources/orders/
├── pages/
│   └── edit.go
├── resource.go
└── table.go
```

`pages/edit.go` has `func Edit() *larakit.ResourcePage[models.Order]`, with a `Load` that sends the time the page was
opened. The command adds `Pages(pages.Edit())` to the resource right after `larakit.For[...](...)`, with the import
of the `pages` package. A page made later joins the same call: `Pages(pages.Edit(), pages.List())`. The file and the
function are named for the page's type, so `make page Index --resource orders --type list` writes `pages/list.go`
with `func List()`.
<!-- /go -->
<!-- rust -->
```text
src/admin/resources/orders/
├── pages/
│   ├── edit.rs
│   └── mod.rs
├── mod.rs
└── table.rs
```

`pages/edit.rs` has `pub fn page() -> ResourcePage<Order>`, with a `.load(...)` that sends the time the page was
opened, and `pages/mod.rs` lists it with `pub mod edit;`. The command adds `mod pages;` to the resource's `mod.rs`
and `.pages([pages::edit::page()])` right after `Resource::new(...)`. A page made later joins the same list:
`.pages([pages::edit::page(), pages::list::page()])`. The file is named for the page's type, so
`make page Index --resource orders --type list` writes `pages/list.rs`.
<!-- /rust -->

[Resources](../resources/pages.md#drawing-a-resources-pages-yourself) shows what the component gets and what the
loader sends.

A `view` page needs a viewable resource, and a viewable resource needs a form or an
[infolist](../infolists/overview.md). The resource that `make resource` writes has neither, so for `--type view`
the command says what to add:
<!-- go -->
mark the resource with `Viewable()`, and give it a form or an infolist.
<!-- /go -->
<!-- rust -->
mark the resource with `.viewable()`, and give it a form or an infolist.
<!-- /rust -->

For a resource made in one file, the command writes only the component and names it in that file:
<!-- go -->
`PageComponent("edit", "orders/Edit")` right after `larakit.For[...](...)` in `admin/orders.go`.
<!-- /go -->
<!-- rust -->
`.page_component("edit", "orders/Edit")` right after `Resource::new(...)` in `src/admin/orders.rs`.
<!-- /rust -->

Run `make resource` first: without the resource the command stops, or in a terminal offers to make it. When it
can't find the resource in its file, it prints the line to add. Running it again says the resource has the page already; to give the page another
component, pass `--force`, which replaces the name. An existing `.tsx` is kept unless you pass `--force`.
`--dry-run` writes nothing.

### In a terminal

In a terminal, `make` asks for what the command line leaves out, with arrow keys and Enter:

1. What to make, and its name. A name the command would refuse, such as a keyword, is said under the box and asked
   again.
2. For a page: where it goes, a page of its own in the menu or one of the resources of the project. For a
   resource's page: which one, `list`, `create`, `edit` or `view`, with what draws it now.
3. For a widget: drawn by your component, or stats that Larakit draws.
4. For a file that is there: whether to overwrite it, No unless you say Yes. For a page that another component draws:
   whether to draw it with this one instead.
5. For `--resource` that isn't there: one of the resources there, or to make that resource first.
6. In a project that is both, which language.

What you pass is not asked again, and `--force` overwrites without asking. `--dry-run` asks too, then says what it
would write. Ctrl+C or Esc stops it, and nothing changes. Here `make page` asks three questions:

```bash
npx larakit make page
```

<!-- go -->
```text
┌   LARAKIT   Make  Generate Larakit panel code
│
✓  Name for the page
│  Edit
│
✓  Where does the page go?
│  orders
│
◆  Which of its pages?
╭──────────────────────────────────────────────────────────────────────╮
│   ○ list  the table, with its search and filters                     │
│   ○ create  the form that makes a record                             │
│ ❯ ● edit  a record's form                                            │
│   ○ view  needs Viewable(), with a form or an infolist               │
│ ↑/↓ move · Enter select                                              │
╰──────────────────────────────────────────────────────────────────────╯
```

After Enter:

```text
✓  Which of its pages?
│  edit
│
✓  Created admin/resources/orders/pages/edit.go and resources/js/larakit/components/orders/Edit.tsx (the edit page of orders).
✓  Next ──────────────────────────────────────────────────────╮
│  Added pages.Edit() to admin/resources/orders/resource.go.  │
╰─────────────────────────────────────────────────────────────╯
```
<!-- /go -->
<!-- rust -->
```text
┌   LARAKIT   Make  Generate Larakit panel code
│
✓  Name for the page
│  Edit
│
✓  Where does the page go?
│  orders
│
◆  Which of its pages?
╭──────────────────────────────────────────────────────────────────────╮
│   ○ list  the table, with its search and filters                     │
│   ○ create  the form that makes a record                             │
│ ❯ ● edit  a record's form                                            │
│   ○ view  needs .viewable(), with a form or an infolist              │
│ ↑/↓ move · Enter select                                              │
╰──────────────────────────────────────────────────────────────────────╯
```

After Enter:

```text
✓  Which of its pages?
│  edit
│
✓  Created src/admin/resources/orders/pages/edit.rs and resources/js/larakit/components/orders/Edit.tsx (the edit page of orders).
✓  Next ────────────────────────────────────────────────────────────╮
│  Added pages::edit::page() to src/admin/resources/orders/mod.rs.  │
╰───────────────────────────────────────────────────────────────────╯
```
<!-- /rust -->

Without a terminal, in CI, a pipe or an agent, nothing is asked: pass the name and the flags. The command stops where
it would ask, with a message that says what is missing: a name, `--type` for a resource's page, or `--force` for a
file that exists.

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
