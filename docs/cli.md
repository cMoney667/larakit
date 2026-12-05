---
title: The command line
description: Every npx larakit command and option.
---

# The command line

The `larakit` command adds a panel to a project, turns roles on and off, and starts and tests plugins. It runs on your
own machine with Node.js 20.11 or later; your project and your server never need Node.

```bash
npx larakit install
```

`pnpm dlx larakit ...` and `bunx larakit ...` work the same way. `npx larakit --help` (or `-h`, or no command at all)
prints every command and option.

| Command | What it does |
|---|---|
| [`larakit install`](#install) | Adds a panel to the Laravel Go or Rust project in this directory |
| [`larakit roles install`](#roles-install) | Keeps roles and permissions in the database |
| [`larakit roles remove`](#roles-remove) | Goes back to permissions in code |
| [`larakit plugin new <id>`](#plugin-new) | Starts a plugin for Go and Rust |
| [`larakit plugin test [directory]`](#plugin-test) | Checks a plugin, also in a real browser |

Commands that change files list each file first, as `create` or `change`, and ask before they write. Without a
terminal to answer in, such as in a script, they stop and ask for `--yes`. The changes show in git, so you can undo
them there. An unknown command or option prints the help and exits with code 2.

## install

```bash
npx larakit install [--path /admin] [--roles | --no-roles] [--super id,id] [--no-screen] [--lang go|rust] [--local path] [--yes]
```

Adds an admin panel to the Laravel Go or Rust project in the current directory. It asks for what the options leave
out. [Installation](getting-started/installation.md) shows what it writes.

| Option | What it does |
|---|---|
| `--path /admin` | The panel's address. Lowercase letters, digits and dashes, such as `/admin` or `/blog/admin`. Without it, the command asks, with `/admin` as the default |
| `--roles` | Keeps roles and permissions in the database |
| `--no-roles` | Doesn't. Without either, the command asks; the answer defaults to yes. With `--yes` or without a terminal, roles stay off |
| `--super id,id` | The user ids of the super admins, who may do everything. Only with roles. Without it, the command asks |
| `--no-screen` | Leaves out the [Roles screen](permissions.md#the-roles-screen). Without it, the command asks; the answer defaults to yes. With `--yes` or without a terminal, the screen is added |
| `--lang go`, `--lang rust` | The project's language. Only needed when a project is both |
| `--local path` | Uses a Larakit checkout on this computer in place of the published package. In Go it adds a `require` and a `replace` to `go.mod`; in Rust a `path` dependency |
| `--yes`, `-y` | Changes the files without asking |

What it does:

- Writes the panel to `admin/admin.go` (Go) or `src/admin.rs` (Rust). If that file exists and the command did not
  make it, it stops.
- Registers the panel: `admin.Panel()` in `Packages` in `bootstrap/app.go`, or
  `providers.add(crate::admin::panel())` in `with_providers` in `src/app.rs`. In Rust it also adds `pub mod admin;` to
  `src/lib.rs`. When it can't tell where the line goes, it tells you to add it yourself and exits with code 1.
- In Rust, adds `larakit` to `[dependencies]` in `Cargo.toml`. In Go, `go mod tidy` fetches the module afterwards.
- Runs `gofmt` on the Go files it wrote.
- Prints what to run next: `go mod tidy`, then `go run . migrate` in Go; `cargo run -- migrate` in Rust.

The new panel lets in people who are logged in. When the project has a `User` model with a name and an email, the
panel also gets a user menu with "Log out". Running the command again when the panel is there changes nothing.

With roles on and no super admin, the panel is empty for everyone, and the command says so.

## roles install

```bash
npx larakit roles install [--super id,id] [--no-screen] [--lang go|rust] [--yes]
```

Turns roles on in a panel that `larakit install` made. It writes one setting between the `// larakit:roles` and
`// larakit:roles end` lines of the panel file:

```go
// Roles keep who may do what in the database. Super admins may do everything.
Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}, Screen: true},
```

```rust
// Roles keep who may do what in the database. Super admins may do everything.
.roles(larakit::Roles::logged_in().super_admins(["1"]).screen())
```

| Option | What it does |
|---|---|
| `--super id,id` | The user ids of the super admins. Without it, the command asks |
| `--lang go`, `--lang rust` | The project's language, when a project is both |
| `--yes`, `-y` | Changes the file without asking |

A user id is letters, digits and `@ . _ + -`. If the panel file has no `larakit:roles` lines, the command prints the
setting so you can add it yourself. If roles are on already, nothing changes. Run your migrations afterwards: the
panel brings the tables of the roles. [Permissions](permissions.md) explains roles.

## roles remove

```bash
npx larakit roles remove [--lang go|rust] [--yes]
```

Turns roles off again, by emptying the lines between `// larakit:roles` and `// larakit:roles end`. The tables
`larakit_roles`, `larakit_role_permissions` and `larakit_role_users` stay, with their rows; drop them yourself if you
want them gone.

To change the super admins, run `roles remove`, then `roles install --super ...`, or edit the setting in the file.

## plugin new

```bash
npx larakit plugin new <id> [--lang go,rust] [--module github.com/you/larakit-id] [--local path]
```

Creates a plugin in a new directory, `larakit-<id>`, with an example of a column, a field, a widget, a page and a
route. The id is lowercase letters, digits and single dashes, and starts with a letter.

| Option | What it does |
|---|---|
| `--lang go,rust` | The languages of the plugin: `go`, `rust` or `go,rust`. The default is both |
| `--module path` | The Go module path. The default is `example.com/larakit-<id>` |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |

It prints what to run next: `cd larakit-<id>`, `go mod tidy` for Go, then `npx larakit plugin test`.
[Plugins](plugins.md) explains every part, and [Custom pages](panel/pages.md) the page.

## plugin test

```bash
npx larakit plugin test [directory] [--skip go,rust,browser]
```

Tests the plugin in a directory, the current one by default. It prints `ok`, `FAIL`, `warn` or `skip` for each step,
and exits with code 1 when a step failed.

1. Reads `larakit.json` and checks it: names, the protocol, the languages and the files it names.
2. Warns when the stylesheet loads something from another site.
3. Loads the script outside a browser, checks that it adds exactly what the manifest lists, and draws each component
   with odd values and with the examples in `larakit.test.json`.
4. Opens the plugin in a Chrome, Chromium or Edge on this computer, in Larakit's real UI with a pretend server,
   light on a computer and dark on a phone. Errors, fields the keyboard can't reach and requests without the CSRF
   token fail; hard-to-read text and controls without a name are named. Your own browser tests go in
   `larakit.browser.mjs`.
5. Runs `go vet ./...` and `go test ./...` for Go, and `cargo test` for Rust. It warns when no test calls the plugin's
   `Check()` or `check()`. A plugin inside your application has no `go.mod` or `Cargo.toml` of its own: then the
   command finds the application's, in a folder above, and runs `go vet` and `go test` on the plugin's folder, or
   `cargo test` on the whole application.

| Option | What it does |
|---|---|
| `--skip go,rust,browser` | Leaves out the steps for these languages, or the browser, or both |

The browser has an empty profile and reaches only this computer. Without a browser the step is skipped; set
`LARAKIT_BROWSER` to the path of one to say where it is.

This runs the plugin's code, so test only code you trust.
