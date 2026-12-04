# Changelog

Larakit follows [Semantic Versioning](https://semver.org). Until 1.0, a minor version may change the API.

## 0.1.0-beta.1

The first beta, for Laravel Go (go.laravel.com v0.2) and Laravel Rust (laravel-rust 0.2).

- One React UI and one JSON protocol for Go and Rust, checked by shared tests on SQLite, PostgreSQL and MySQL.
- Tables: search, sorting, filters, columns that can be hidden, bulk actions, pages of records.
- Forms: text, select with search and many-to-many, checkbox, toggle, radio, dates, sections, conditions.
- Editing safely: two people changing one record don't overwrite each other.
- Dashboard: stats, bar and line charts, lists, a date filter.
- Themes, layouts, dark mode, custom CSS and icons.
- Plugins: columns, fields, widgets, pages, themes and routes, tested with `larakit plugin test`.
- Permissions: view rules for screens and records, `Can` by name, and roles kept in the database.
- `larakit install`, `larakit roles install` and `larakit roles remove`.
