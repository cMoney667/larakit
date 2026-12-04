# Larakit

Admin panels for [Laravel Go](https://laravel.com/go) and [Laravel Rust](https://laravel.com/rust).

You describe screens in Go or Rust: tables, forms, actions, dashboards. Larakit serves them with a
polished React UI that needs no Node in your project. Both languages speak the same JSON protocol,
so they get the same UI, the same themes and the same plugins.

> Larakit is in beta. Until 1.0, a minor version may change the API.

## Install

In a Laravel Go or Rust project:

```bash
npx larakit install
```

`pnpm dlx larakit install` and `bunx larakit install` work too. The command asks for the panel's address and
whether to keep roles in the database, shows the files it will change and asks before changing them.
It writes the panel to `admin/admin.go` or `src/admin.rs` and registers it with one line. The panel lets in people who
are logged in, and its user menu shows who they are and has "Log out" (`Logout: auth.Logout` in Go, `.logout::<User>()`
in Rust).

## A screen

Go:

```go
larakit.For[models.User]("users", "Users").Icon("user").
	Columns(
		larakit.Text("name", "Name").Sortable().Searchable(),
		larakit.Text("email", "Email"),
	)
```

Rust:

```rust
Resource::new("users", "Users", User::query)
    .icon("user")
    .columns([
        text("name", "Name", |u: &User| u.name.clone()).sortable(User::name).searchable(User::name),
        text("email", "Email", |u: &User| u.email.clone()),
    ])
```

Add it to the panel's `Screens` in Go, or with `.screen(...)` in Rust.

## What's inside

- **Tables:** search, sorting, filters, columns people may hide, bulk actions, pages of records, a view page and delete.
- **Forms:** text, searchable selects with many-to-many and "create new", checkboxes, toggles, dates, file and image uploads,
  sections, tabs, conditions, "create & create another". Forms open in a dialog, in a drawer, or on pages of their own
  with addresses you can share (`Layout{Form: "page"}`, `form: "page"`). Two people editing one record never overwrite each other, and a
  visitor whose session ended signs in again without losing what they typed.
- **Actions:** for one record, for many, or above the table, with a confirmation or a small form of their own.
- **Global search:** a box at the top (⌘K) finds records of every screen you mark with `GloballySearchable()` (Rust: `.globally_searchable()`).
- **Dashboards:** stats with small charts, bar, line, column and doughnut charts, and lists, with a date filter. Bars, slices and rows link to the records behind them.
- **Looks:** themes, light and dark, layouts, your own CSS and icons.
- **Permissions:** who may enter, view rules for screens and records, permissions by name, and optional roles
  kept in the database (`larakit roles install`). Roles have no screen yet: give them in code, such as a seeder.
- **Safe by default:** CSRF, a strict Content Security Policy, `nosniff`, no framing, and uploaded files that can't run.
- **Plugins:** columns, fields, widgets, pages, themes and routes, in one package for Go and Rust.
  `npx larakit plugin new <id>` starts one and `npx larakit plugin test` checks it, also in a real browser.

## Large tables

A table of a million records answers in tens of milliseconds, as long as the database helps:

- Give every sortable and filterable column an index, together with the key: `(title, id)`, `(status, id)`.
- Index foreign keys such as `user_id`.
- Search looks at every row. On PostgreSQL a `pg_trgm` index on the searched columns makes it fast.
- Searching or sorting by a related column, such as the author's name, is slower: up to a few seconds at a million rows.
- Count and sum in the database for dashboard widgets; don't load every record.

Build Go applications with Go 1.27.4 or later, which fixes a crash in `net/http` (GO-2026-6859).

## Try it

`./demo-run.sh` starts a small shop on this machine with SQLite: orders, products, categories and customers,
a dashboard, and actions such as "Ship" and "Cancel". Open <http://127.0.0.1:8765/admin>. Its code is in
[`go/demo`](go/demo). `LARAKIT_FORM=dialog ./demo-run.sh` shows the forms over the table instead.

## This repository

| Folder | What it holds |
|---|---|
| `go` | The Go package, `github.com/larakitdev/larakit/go` |
| `rust` | The Rust crate, `larakit` |
| `ui` | The React UI, built into both packages |
| `cli` | The `larakit` command and the plugin template |
| `protocol` | The JSON protocol and the cases every backend must pass |
| `plugins` | Example plugins |

Run the tests with `go test ./...` in `go`, `cargo test` in `rust` and `npm test` in `cli`.
Set `LARAKIT_TEST_DATABASE_URL` to run them on PostgreSQL or MySQL.

## Security

Please report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## License

MIT. See [LICENSE](LICENSE).

Laravel is a trademark of Laravel Holdings Inc. Larakit is an independent project.
