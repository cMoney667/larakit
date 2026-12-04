# Releasing

Larakit ships three packages from this repository, all with the same version:

| Package | Where | Version lives in |
|---|---|---|
| `larakit` (Rust crate) | crates.io | `rust/Cargo.toml` |
| `larakit` (the command) | npm | `cli/package.json`, and `VERSION` in `cli/install.js` |
| `github.com/larakitdev/larakit-go` | the Go proxy, from a tag of larakit-go | `cli/template/go/go.mod.tmpl` |

The `go` and `rust` folders are copied to the read-only repositories
[larakit-go](https://github.com/larakitdev/larakit-go) and [larakit-rust](https://github.com/larakitdev/larakit-rust)
by `.github/workflows/split.yml`, on every push to `main` and every `v*` tag. The workflow needs a `SPLIT_TOKEN`
secret: a token that may write to both repositories.

## Before

1. Every version above is the same, and `CHANGELOG.md` has a section for it with today's date.
2. `npm run build` in `ui` leaves no change: the bundles in `go`, `rust` and `cli` match the source.
3. CI is green on `main`, on SQLite, PostgreSQL and MySQL.

## Publish

Do these in order: the command installs the crate, so the crate goes first.

1. Tag the commit. The Split workflow gives larakit-go and larakit-rust the same tag, which publishes the Go
   package:

   ```bash
   git tag v0.1.0-beta.2
   git push origin v0.1.0-beta.2
   ```

2. Publish the crate from `rust`: `cargo publish --features laravel-rust/database-sqlite`. Laravel Rust builds only
   with a database driver, so the check before the upload needs one; applications turn on their own.
3. Publish the command from `cli`: `npm publish --tag latest`. A beta needs `--tag latest` spelled out, or
   `npx larakit` would not find it. npm asks for a two-factor code.
4. Once the Split workflow has finished, ask the Go proxy for the module, so that pkg.go.dev shows it:
   `GOPROXY=https://proxy.golang.org go list -m github.com/larakitdev/larakit-go@v0.1.0-beta.2`.
5. Make a GitHub release from the tag, with the changelog's section as its notes. Mark it as a pre-release while
   the version has `-beta`.

## After

In a new Laravel Go project and a new Laravel Rust project, run `npx larakit install`, start the application and
open `/admin`. A published version can't be replaced: if something is wrong, publish the next one.
