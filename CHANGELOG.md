# Changelog

Larakit follows [Semantic Versioning](https://semver.org). Until 1.0, a minor version may change the API.

## 0.3.0 (2026-12-05)

- **Rich button system & ToggleButtons**: Added 12 semantic color tones (`gray`, `primary`, `info`, `success`, `warning`, `danger`, `indigo`, `purple`, `rose`, `orange`, `teal`, `cyan`), 5 style variants (`solid`, `soft`, `outline`, `ghost`, `link`), 4 sizes (`xs`, `sm`, `md`, `lg`), `IconOnly` buttons, and `ToggleButtons` with `Solid`/`Soft`/`Outline`, `FullWidth`, and `Choice.Icon` support.
- **shadcn-style theming & replaceable UI slots**: Added 33 CSS design tokens with `@layer` cascade, `npx larakit theme list|publish`, and 22 replaceable UI slots (`npx larakit ui list|publish`, including `tenantSwitcher`) using `<Slot part="...">` and `Default` wrapper props.
- **Form fields & layout groups**: Added `TagsInput`, `KeyValue`, `Repeater` (card and `Table()` modes), `Slider` (single and `Range()` dual-handle with marks), `CodeEditor`, `MarkdownEditor` (HTML-escaped preview), and `OneTimeCode`, plus `Callout`, `Wizard`, and `Step` layout containers, `RichEditor.MinHeight`/`MaxHeight`, and `Section`/`Tab` icons and badges.
- **Table power features & Data screens**: Added Table `Tabs` with live `tabCounts`, SQL + `<tfoot>` column `Summarize` (`Sum`, `Avg`, `Min`, `Max`, `Count`), inline editable columns (`EditableToggle`, `EditableSelect`, `EditableText`, `EditableNumber` via `PATCH /{resource}/{id}/cell`), row `Groups` / `DefaultGroup`, drag-and-drop `Reorderable`, UTF-8 BOM & formula-safe CSV `Exportable` / `Importable`, `DeferFilters` / `FiltersLayout` (`popover`, `above`, `modal`), column `Icon` / `IconAfter` / `IconColors`, and custom non-model `Data[Row]` (Go) / `DataResource` (Rust) screens.
- **Infolists, Relation Managers & modal upgrades**: Added standalone `Infolist` (`Text`, `Badge`, `Bool`, `Icon`, `Image`, `Color`, `KeyValue`, `Repeatable`, `Rich`, `Markdown`, `Code` entries + shared layout groups + `AllowSee`), scoped `HasMany` / `Relation` managers with parent isolation and child CRUD, and `SlideOver` / `ModalEyebrow` / `ModalDescription` / `ModalWidth` / `SubmitLabel` / `CancelLabel` action modal customization.
- **Multi-tenancy, RolesScreen, widgets & request-aware Rust closures**: Added `Panel.Tenancy` / `Panel::tenancy` with `X-Larakit-Tenant` validation (`403` guard), `CurrentTenant` / `larakit::tenant`, tenant-scoped roles, opt-in `Panel.RolesScreen()` / `Panel::roles_screen()`, `PieChart`, `AreaChart`, `AreaSeries`, widget `Empty`/`Filters`/`DeferFilters`/`Assistive`/`WidgetFilter`, and Rust `*_with_request` builders (`navigation_badge_with_request`, `load_with_request`, `form_with_request`, `*_with_request` widgets and actions).
- **Native topbar styling, TopbarActions & 22 Render Hooks**: Added styled native `Link` options (`Color`, `Variant`, `Size`, `Badge`, `BadgeColor`, `IconOnly`), native `TopbarActions` (`POST {p}/api/topbar/actions/{action}`), and 22 canonical render hooks supporting both zero-JS server items (`HookButton`, `HookAction`, `HookBadge`, `HookBanner`, `HookText`) and plugin components (`api.hook(name, Component)`).
- **CLI DX, AI Skills & Multilingual READMEs**: Added `npx larakit make resource|page|widget`, `npx larakit hooks list|publish`, `npx larakit skills list|install`, 10 bundled AI agent `SKILL.md` guides + `AGENTS.md`, English default README, and 6 translated READMEs (`tr`, `es`, `de`, `fr`, `ja`, `zh-CN`).

## 0.2.0 (2026-12-05)

- **Localization (64 languages + RTL)**: Bundles all 64 Laravel Filament languages (`am` through `zh_TW`),
  with automatic RTL layout direction for Arabic (`ar`), Central Kurdish (`ckb`), Persian (`fa`), Hebrew (`he`),
  and Urdu (`ur`). Configure via `Locale` / `LocaleOf` in Go or `.locale(...)` / `.locale_by(...)` in Rust.
- **Laravel-style language publishing & custom overrides**: Publish editable `<locale>.json` files into
  `lang/vendor/larakit/` via `npx larakit lang list` and `npx larakit lang publish <code>`. Partial overrides,
  custom new languages (with optional `"_dir": "rtl"`), embedded `LangFS`, and programmatic `Translations` /
  `TranslationsOf` (Rust: `.lang_dir(...)`, `.translations(...)`, `.translations_by(...)`) layer cleanly on top
  of built-in strings.
- **Delayed loading skeletons & replaceable slots**: Responses faster than `LoadingDelay` (default `150` ms) render no
  skeleton flash; slower loads display tailored placeholders. Plugins can now replace `loading` and `empty` parts
  in addition to `nav`, `topbar`, `table`, `form`, and `dashboard`.
- **Built-in rich text editor & color picker**: Added `RichEditor` (Rust: `rich_editor`) with strict HTML sanitization
  and configurable `.Toolbar(...)` buttons, plus `TextInput(...).Color()` (Rust: `.color()`).
- **Page forms with layout groups**: `NewPageForm` (Go) and `Page::form` (Rust) now accept `Section`, `Tabs`, `Fieldset`,
  and `Grid` containers alongside `.Columns(...)` / `.form_columns(...)`.
- **Lucide icons & visual polish**: Replaced custom UI paths with `lucide-react` icons and refined the default `ink`
  theme contrast, elevation, and typography.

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
