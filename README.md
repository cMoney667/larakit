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
  <a href="https://larakit.com/docs"><img alt="Read the docs" src="docs/images/docs-button.svg" height="52"></a>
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

Larakit is before 1.0, so a minor version may still change the API. The [changelog](CHANGELOG.md) says what
changed.

## Install

In a Laravel Go or Laravel Rust project:

```bash
npx larakit install
```

It finds the project's language, asks a few questions, shows every file it will change and asks before changing
them. Then open `/admin`. The [installation guide](docs/getting-started/installation.md) has the details, and
[your first screen](docs/getting-started/first-screen.md) shows what to write next.

## What's inside

- **Tables:** search, sorting, filters, bulk actions; each record becomes a card on a phone.
- **Forms:** every common field, uploads, sections and tabs, conditional fields; in a dialog, a drawer or a page.
- **Actions, dashboards and custom pages,** with ⌘K search across screens.
- **Permissions:** rules in code, permissions by name, and roles in the database. Every check runs on the server.
- **Themes and plugins:** eight themes with dark mode, and plugins that bring columns, fields, widgets and pages.
- **Safe by default:** CSRF, a strict Content Security Policy, and a panel that won't start without an access rule.

## Requirements

| | Version |
|---|---|
| Go | 1.27.4 or later, with go.laravel.com v0.2 |
| Rust | 1.99 or later, with laravel-rust 0.2 |
| Databases | SQLite, PostgreSQL and MySQL |
| The `larakit` command | Node.js 20.11 or later, only on your machine |

## Contributing

Larakit is made in this repository: `go` and `rust` hold the packages, `ui` the React UI, `cli` the `larakit`
command, and `protocol` the JSON protocol with the tests every language must pass.
[larakit-go](https://github.com/larakitdev/larakit-go) and [larakit-rust](https://github.com/larakitdev/larakit-rust)
are read-only copies. Issues and pull requests are welcome; for a larger change, please open an issue first.

Please report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## License

MIT. See [LICENSE](LICENSE). Laravel is a trademark of Laravel Holdings Inc. Larakit is an independent project, not
made by or affiliated with Laravel.
