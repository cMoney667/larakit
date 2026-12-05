# Changelog

Larakit follows [Semantic Versioning](https://semver.org). Until 1.0, a minor version may change the API.

## Unreleased

- The server's own messages are in the visitor's language: validation errors, the Roles screen's messages, the
  default Delete action and its confirmation, and the built-in permission names. They come from the same language files,
  under keys that start with `server.` and `roles.`. Every text is now in all 64 languages, and a test keeps it so.
- A Roles screen: `Screen: true` in Go and `.screen()` in Rust, next to roles in the database. It shows the roles with
  how many people have each, their permissions grouped and searchable with "All", "View only" and "None", and the
  people who have a role. Roles can be created, copied and deleted, and given or taken there. It needs the `roles`
  permission; nobody can give a permission they don't have or change their own roles. People come from `users` by
  default, and `People` (Rust: `.people(...)`) picks another table. `larakit install` asks whether to add it. See
  [Permissions](docs/permissions.md#the-roles-screen).
- Saving a role on the Roles screen first shows what changes: the permissions it gets and loses, and how many people
  have it.
- A "People" tab on the Roles screen shows what someone can do and why: their roles, and each permission with the roles
  that give it. Its address is `#/roles?person=<id>`, and the names in a role's people open it.
- "See the panel as this role" on the Roles screen opens the panel as a role sees it, with a bar that ends the
  preview. Nothing can be saved during it, and it works only for a role the visitor fully has. The UI sends
  `X-Larakit-As`, and `/api/panel` answers with `preview`.
- Security review (LA-248). `protocol/conformance/attacks.json` tries what someone might do to get more than they were
  given, in both languages. Fixed on the way:
  - A file is sent only through a record the visitor may see that has it, or to the visitor who uploaded it. The UI
    asks with `&record=`.
  - Keys that are no field of the form no longer reach the input struct.
  - A page's form keeps the rules of its fields (`AllowSee`, `AllowChange`). An action's form refuses them, as they
    would mean nothing there.
  - A `List` widget that opens a screen is shown only to visitors who may see that screen.
  - HTML, SVG, XML and JavaScript uploads need their exact kind in `Accept`; `image/*` no longer takes SVG.
  - "You can't change your own roles" also holds for an id with a space or another letter case.
  - The options of a remote select are only for those who fill in the form. A visitor who only looks gets the labels
    of what a record they see has, with `&record=`, which the UI sends.
  - Adding an option to a select also asks `AllowCreate`.
  - A table search is at most 100 characters, as the global search.
  - Screens can't be named `page` or `widget`.
  - Rust: the panel's page keeps its security policy at `/admin/` too.
- Rust: `.super_admins([...])` now adds to `.super_admin(...)` instead of replacing it, as `SuperAdmins` and `Super`
  do in Go.
- A roles field for a person's form: `RolesField("Roles")` in Go and `roles_field("Roles")` in Rust. It lists the
  roles as checkboxes and saves them with the record, with the rules of the Roles screen. See
  [Roles in a person's form](docs/permissions.md#roles-in-a-persons-form).
- The HTML of a rich editor is now cleaned on the server too, before the input is validated, with the same tags the
  panel allows. Until now only the browser cleaned it, so a request sent around the panel could save a script. Go
  uses [bluemonday](https://github.com/microcosm-cc/bluemonday), Rust uses [ammonia](https://crates.io/crates/ammonia).
- Dependencies are checked for known vulnerabilities on every pull request and once a week: `govulncheck`,
  `cargo audit` and `npm audit`. [SECURITY.md](SECURITY.md) says what to report and what helps.

## 0.2.0 (2026-12-05)

- The panel speaks the 64 languages of Filament, from `am` to `zh_TW`. Pick one with `Locale` in Go and `.locale(...)`
  in Rust, or one for each visitor with `LocaleOf` and `.locale_by(...)`. Arabic, Central Kurdish, Persian, Hebrew
  and Urdu are shown right to left. See [Localization](docs/panel/localization.md).
- Change the panel's texts as in Laravel: `npx larakit lang publish tr` copies `tr.json` into `lang/vendor/larakit/`,
  where you edit it, and `npx larakit lang list` lists the languages. A file can change a few texts or add a
  language of its own, with `"_dir": "rtl"` if it is written right to left. Texts can also come from code:
  `Translations` and `TranslationsOf` in Go, `.translations(...)` and `.translations_by(...)` in Rust, and files
  from `LangFS` in Go or `.lang_dir(...)` in Rust.
- A loading placeholder appears only when an answer takes longer than `LoadingDelay`, 150 ms by default, so fast
  pages don't flicker. Plugins can replace the `loading` and `empty` parts too.
- A rich editor: `RichEditor` in Go and `rich_editor` in Rust, with the buttons of its toolbar set by
  `.Toolbar(...)`. Its HTML is cleaned in the browser.
- A color picker: `TextInput(...).Color()` in Go and `.color()` in Rust.
- A page's form can be arranged with `Section`, `Tabs`, `Fieldset` and `Grid`, and `.Columns(...)` in Go or
  `.form_columns(...)` in Rust, as a resource's form can.
- The icons are [Lucide](https://lucide.dev) icons now, and the `ink` theme has clearer contrast, shadows and type.

## 0.1.0 (2026-12-05)

- Pages of a record, such as `#/posts/7/history`: `RecordPages(larakit.NewPage(...))` in Go and
  `.record_pages([Page::new(...)])` in Rust, with widgets and buttons that read the record with `larakit.Record[Post](ctx)`
  (Rust: `larakit::record::<Post>()?`). They are in the ⋮ menu of each row.
- A page of the panel can hold a form with a Save button, such as settings:
  `NewPage("settings", "Settings").Form(larakit.NewPageForm(load, save, fields...))` in Go and
  `Page::new("settings", "Settings").form([fields], load, save)` in Rust. Saving needs `page.{name}.save`.
- A number next to a screen in the menu: `NavigationBadge(func(ctx) (int, error))` in Go and
  `.navigation_badge(|| async { ... })` in Rust. It is read again on every new page and after every change.
- CI no longer runs on every push to main: only on version tags, pull requests, pushes whose message has `[ci]`, and
  by hand.
- A file that a record lets go of, because it was replaced, removed or the record was deleted, is deleted from the
  disk once the change is saved. `KeepFiles()` (Rust: `keep_files()`) keeps them.
- `npx larakit plugin test` works on a plugin inside an application: it finds the application's `go.mod` or
  `Cargo.toml` in a folder above and tests with it, instead of failing.
- `Money("EUR").Cents()` (Rust: `.money("EUR").cents()`) shows an amount kept in cents: `1999` is €19.99.
- Go: `Column(...)` now works on yes/no, empty and date filters too. Before, they kept comparing the filter's name.
- Custom pages without a plugin: `Pages` in Go and `.page(...)` in Rust add a page to the menu with a heading, a
  description, buttons (with a form if you like) and widgets. Its permissions are `page.{name}` and
  `page.{name}.action.{action}`. See [Custom pages](docs/panel/pages.md).
- Breaking: a plugin's page takes its function with `Load` (Rust: `.load(...)`):
  `NewPage("ratings", "Ratings").Load(load)` and `Page::new("ratings", "Ratings").load(load)`.
- Rust: `.query(|request, query| ...)` limits a screen's records for each visitor, as `Query` does in Go. Records
  left out don't count in totals and can't be opened by address.
- On PostgreSQL, search uses a `pg_trgm` index on the column, also when the text has Turkish letters, in Go and Rust
  alike. On a table of 300,000 rows, a search went from 70 ms to 2 ms.

## 0.1.0-beta.2 (2026-12-04)

- The Go package moved to `github.com/larakitdev/larakit-go`. Change the import path and run `go mod tidy`; the old
  path is marked as moved.
- [larakit-go](https://github.com/larakitdev/larakit-go) and [larakit-rust](https://github.com/larakitdev/larakit-rust)
  are read-only copies of the `go` and `rust` folders, so each language has a repository of its own.

## 0.1.0-beta.1 (2026-12-04)

The first beta, for Laravel Go (go.laravel.com v0.2) and Laravel Rust (laravel-rust 0.2).

- One React UI and one JSON protocol for Go and Rust, checked by shared tests on SQLite, PostgreSQL and MySQL.
- Tables: search, sorting, filters, columns that can be hidden, bulk actions, pages of records.
- Forms: text, select with search and many-to-many, checkbox, toggle, radio, dates, file and image uploads, sections, tabs,
  conditions, and "save and create another". Closing a changed form asks first.
- Forms in a dialog, in a drawer, or on pages of their own: `#/orders/new`, `#/orders/7`, `#/orders/7/edit`.
- View pages, delete for one record or many, actions with a form of their own, and actions above the table.
- A visitor whose session ended gets a link to sign in again; what they typed stays in the form.
- Security headers: Content Security Policy, `nosniff`, `Referrer-Policy` and `X-Frame-Options`, and `no-store` for the API.
- Editing safely: two people changing one record don't overwrite each other.
- Dashboard: stats, bar and line charts, lists, a date filter.
- Themes, layouts, dark mode, custom CSS and icons.
- Plugins: columns, fields, widgets, pages, themes and routes, tested with `larakit plugin test`.
- Permissions: view rules for screens and records, `Can` by name, and roles kept in the database. Roles have no screen yet.
- A demo shop in its own repository, [larakitdev/demo](https://github.com/larakitdev/demo).
- Clicking a row opens the record; a row's actions are in a menu; view pages show values as text, with breadcrumbs.
- A calendar for date and date-time fields and filters, instead of the browser's own; a drop zone for files.
- On a phone, tables show each record as a card. Dates of this year leave the year out.
- `Labels` (Go) and `labels` (Rust) set a badge's text; a badge of a field with options shows their labels.
- Buttons as you want them: `.Color`, `.IconOnly`, `.InMenu` and `.Outside` for actions, and `ViewButton` and `EditButton`
  for a row's View and Edit (Rust: `.color`, `.icon_only`, `.in_menu`, `.outside`, `.view_button`, `.edit_button`).
- Global search: a box at the top, with ⌘K, finds records of screens marked `GloballySearchable()` (Rust: `.globally_searchable()`).
- Menu groups that fold away: `Layout{Groups: "collapsible"}` (Rust: `groups: "collapsible"`).
- More dashboard widgets: `ColumnChart` and `ColumnSeries` for upright bars, and `DoughnutChart` (Rust: `column_chart`,
  `column_series`, `doughnut_chart`). Stats take `Icon`, `Color`, `Chart` for a small line, and `Href`.
- Widgets link onward: a bar or slice with `Href`, a list's rows with `.Screen("orders")`, and `.Link("View all", "orders")`
  at a widget's corner (Rust: `.href`, `.screen`, `.link`).
- An address can open a table searched, sorted and filtered: `#/orders?filter.status=cancelled&sort=-total`.
- "Show as table" under a chart is easier to read: aligned numbers, row lines, and a share column for doughnuts.
- In a dialog or a drawer too, `#/orders/7` opens the record.
- A user menu with "Log out": `Logout: auth.Logout` in Go, `.logout::<User>()` in Rust. `larakit install` sets it up.
- `larakit install`, `larakit roles install` and `larakit roles remove`.

Known limits: roles have no screen yet; searching and sorting by a related column read every row; replaced and deleted files stay
on the disk.
