---
title: larakit plugin
description: Add, update, start and check plugins.
---

# larakit plugin

## plugin add

<!-- go -->
```bash
npx larakit plugin add <module | git URL | folder> [--version v1.2.3] [--force] [--lang go|rust]
```
<!-- /go -->
<!-- rust -->
```bash
npx larakit plugin add <crate | git URL | folder> [--version v1.2.3] [--force] [--lang go|rust]
```
<!-- /rust -->

A plugin in a folder of a repository is named by the repository's git URL followed by the folder, such as
`https://github.com/larakitdev/larakit/plugins/stars`.
<!-- rust -->
`cargo add` gets the repository and the crate in that folder. When a repository holds several crates and you name
only the repository, the plugin's crate is the one with a `larakit.json` beside its `Cargo.toml`; when several have
one, the command lists their folders for you to pick one.
<!-- /rust -->

Adds a plugin to the project:

1. Fetches it with <!-- go -->`go get`<!-- /go --><!-- rust -->`cargo add`<!-- /rust -->.
2. Copies its `ui` folder to `resources/js/larakit/plugins/<id>/`, with its `larakit.json` beside it.
3. Imports it in `resources/js/app.tsx` and passes it to `larakit({ plugins: [...] })`.
4. Adds it to the panel, <!-- go -->`Plugins: []*larakit.Plugin{stars.Plugin()}`<!-- /go --><!-- rust -->`.plugin(larakit_stars::plugin())`<!-- /rust -->.
   When the plugin's function takes arguments, it prints the line to add under "Do this yourself" instead, and exits
   with code 1.
5. Runs the doctor.

There is no npm step: your project's Vite builds the plugin's `ui` with the rest. The copies are not your code, so
the command asks the project's linter and formatter to leave `resources/js/larakit/plugins/` alone. When a step fails,
it puts every file back.

| Option | What it does |
|---|---|
| `--version v1.2.3` | The version to fetch, a tag for a git URL. The default is the latest |
| `--force` | Copies the `ui` over a folder that holds something else |
| `--lang go`, `--lang rust` | The project's language, when a directory has both |

A plugin without a `ui` folder is refused. See [Plugins](../plugins/using.md).

## plugin update

```bash
npx larakit plugin update [id...] [--version v1.2.3] [--force] [--lang go|rust]
```

Updates the plugins you name, or all of them, and copies their `ui` again when it changed. It prints each plugin's
old and new version. A copy that was changed by hand is kept, with the files named, unless you pass `--force`.

## plugin new

```bash
npx larakit plugin new <id> [--lang go,rust] [--module github.com/you/larakit-id] [--local path]
```

Creates a plugin in a new directory, `larakit-<id>`. It has a `larakit.json`, the server code with a column, a field,
a widget, a page and a route as examples, and the browser part in `ui/`: `ui/index.tsx` exports
`definePlugin({ ... })` from `@larakit/react`. The plugin's own `package.json` holds only what its types need;
applications copy the folder with `larakit plugin add`. The id is lowercase letters, digits and single dashes, and
starts with a letter.

<!-- go -->
| Option | What it does |
|---|---|
| `--lang go,rust` | The languages of the plugin: `go`, `rust` or `go,rust`. The default is both |
| `--module path` | The Go module path. The default is `example.com/larakit-<id>` |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |

It prints what to run next:

```bash
cd larakit-<id>
go mod tidy
npm install
npx larakit plugin test
```
<!-- /go -->
<!-- rust -->
| Option | What it does |
|---|---|
| `--lang go,rust` | The languages of the plugin: `go`, `rust` or `go,rust`. The default is both |
| `--local path` | Uses a Larakit checkout on this computer in place of the published packages |

It prints what to run next:

```bash
cd larakit-<id>
npm install
npx larakit plugin test
```
<!-- /rust -->

`npm install` is only there to check the types of `ui/`. [Plugins](../plugins/using.md) explains every part, and
[Pages](../configuration/pages.md) the page.

## plugin test

```bash
npx larakit plugin test [directory] [--skip go,rust]
```

Tests the plugin in a directory, the current one by default. It prints `ok`, `FAIL`, `warn` or `skip` for each step,
and exits with code 1 when a step failed.

1. Reads `larakit.json` and checks it: names, the protocol, the languages and the `ui` folder it names.
2. Checks the `ui` folder. It may import only `react`, `@inertiajs/react`, `@larakit/react`, `@larakit/core` and its
   own files, since an application copies only the folder. `index.tsx` has a default export. It draws the names that
   `larakit.json` lists. Its CSS loads nothing from another site.
3. Checks the types of `ui/` with `tsc --noEmit`. Run `npm install` in the plugin first; without TypeScript there, the
   step is skipped.
<!-- go -->
4. Runs `go vet ./...` and `go test ./...`. It warns when no test calls the plugin's `Check()`. A plugin inside your
   application has no `go.mod` of its own: then the command finds the application's, in a folder above, and runs
   `go vet` and `go test` on the plugin's folder.
<!-- /go -->
<!-- rust -->
4. Runs `cargo test`. It warns when no test calls the plugin's `check()`. A plugin inside your application has no
   `Cargo.toml` of its own: then the command finds the application's, in a folder above, and runs `cargo test` on the
   whole application.
<!-- /rust -->

| Option | What it does |
|---|---|
| `--skip go,rust` | Leaves out the steps for these languages |

This runs the plugin's code, so test only code you trust.
