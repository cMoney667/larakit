# Larakit protocol, version 1 (draft)

Every backend (Go, Rust) serves the same JSON to the same UI. `{p}` is the panel path.

| Request | Answer |
|---|---|
| `GET {p}` | HTML shell that loads the UI. Never cached without asking; file addresses carry a content id, and files are sent as Brotli or gzip when the browser accepts it |
| `GET {p}/api/panel` | Panel definition, see `panel.schema.json` |
| `GET {p}/api/search?q=` | `{groups: [{screen, label, results: [{id, title, details}]}]}`, see Global search |
| `GET {p}/api/badges` | `{badges: {resource: number}}`, see Menu badges |
| `GET {p}/api/dashboard/{widget}` | What a widget shows, see Dashboard |
| `GET {p}/api/plugins/{id}/pages/{page}` | What a plugin's page shows, see Pages |
| `GET {p}/api/{page}/widgets/{widget}` | What a widget of a page of the panel shows, see Pages of the panel |
| `POST {p}/api/{page}/actions/{action}` | 200 `{message}`, a button of a page of the panel, see Pages of the panel |
| `GET {p}/api/{resource}?page&perPage&search&sort&filter.{name}` | `{data: [{id, cells, can}], total, page, lastPage}`, see Tables |
| `GET {p}/api/{resource}/filters/{filter}` | `{options, more}`, as for Selects |
| `POST {p}/api/{resource}/bulk/{action}` | 200 `{message, done, skipped}`, see Tables |
| `GET {p}/api/{resource}/{id}` | `{id, version, values, cells, can}`; `cells` are as a table row shows them |
| `GET {p}/api/{resource}/options/{field}` | `{options, more}`, see Selects |
| `POST {p}/api/{resource}/options/{field}` | 201 `{option}`, see Selects |
| `GET {p}/api/notifications` | `{data, unread}`, see Topbar |
| `POST {p}/api/notifications/read` | `{ids}` (at most 100) or `{all: true}`. Answers as above, or 422 |
| `POST {p}/api/{resource}` | 201 `{id}` |
| `PUT {p}/api/{resource}/{id}` | 200 `{id}`, or 409 `{message, version, values}` |
| `POST {p}/api/{resource}/{id}/actions/{action}` | 200 `{message}`, see Actions |
| `POST {p}/api/{resource}/actions/{action}` | 200 `{message}`, an action above the table, see Actions |
| `POST {p}/api/{resource}/uploads/{field}` | `multipart/form-data` with `file`. 201 `{value, name, size}`, see Files |
| `GET {p}/api/{resource}/files/{field}?path&record` | The stored file, see Files |

Rules every backend must follow:

1. `id` is a string.
2. `sort` is a column key, with `-` in front for descending. A column that is not sortable answers 422. Records with the same
   value follow their key in the same direction, so an index on the column and the key serves the whole order.
3. `search` looks only at searchable columns and ignores case, on every database also for `Çç Ğğ Öö Şş Üü`.
   `I`, `ı`, `İ` and `i` count as one letter, because their case depends on the language.
4. Invalid input answers 422 `{message, errors: {field: [text]}}`.
5. Unauthorized answers 403. Hiding a button is never the check.
6. A field the form does not declare is never written.
7. Writes carry the `X-XSRF-TOKEN` header, read from the `XSRF-TOKEN` cookie.
8. `visibleWhen`, `requiredWhen` and `disabledWhen` run in the browser only. The server still validates everything.
   `hiddenOn` and `disabledOn` are the server's: it puts its own value in place of what was sent.
9. The number of queries for a page does not depend on the number of rows.
10. `version` is opaque text that changes when a form value that the visitor sees changes. `PUT` sends it
    back in `X-Larakit-Version`. Without it the answer is 428. If the record changed since, nothing
    is written and the answer is 409 with the current version and values.
11. The version check and the write happen in one transaction, on a locked row.
    Order of answers: 404, 403, 428, 422, 409.

## Signing in again

`Access` decides who may enter. A panel with `Login` (Go) or `.login(...)` (Rust), such as `/login`, sends a visitor that
it refuses from `GET {p}` to that address, and its requests under `{p}/api/` answer 401 `{message, login}`. Without it
they answer 403. On 401, and when a request was sent to a page that is not JSON, the UI keeps an open form as it is and
asks the visitor to sign in again in another tab, with a link to `login`. On 419 it asks for a new token once and tries again.
A form that has changes asks before it closes.

## Menu badges

A resource with `badge` true has a number next to it in the menu. `GET {p}/api/badges` answers with the number of each
such resource that the visitor may see; a 0 is left out. The UI asks when the panel opens, on every new address and
after every request that changes something. Go: `NavigationBadge(func(ctx) (int, error))`, Rust:
`.navigation_badge(|| async { ... })`.

## Global search

A resource with `globalSearch` true is searched from the box at the top of the panel (⌘K or Ctrl+K). Go: `GloballySearchable()`,
Rust: `.globally_searchable()`. It needs a searchable column. `GET {p}/api/search?q=` searches its searchable columns, as the
table's search does, and answers with up to 5 records of each such screen, newest first, that the visitor may see.
A result's `title` is the first searchable column, `details` the others. Screens with nothing found are left out; `q` shorter
than two letters finds nothing, and longer than 100 is 422. A result opens the record's view, or its form when the screen has
no view. In a dialog or a drawer too, `#/{resource}/{id}` and `#/{resource}/{id}/edit` open the record above its table.

## Actions

`actions` of a resource are buttons of a row, `headerActions` buttons above the table. Each is `{name, label, confirm, danger, icon, form}`,
and when they are set `color` (`gray`, `primary`, `info`, `success`, `warning` or `danger`, for the icon and the text), `iconOnly`
(the label is the tooltip; it needs an icon) and, for a row's action, `place`: `menu` puts it in the row's ⋮ menu, `row` keeps it out.
Without `place`, a row with more than one such action puts them in the menu. An action without an icon shows its label only.
Go: `.Color`, `.IconOnly`, `.InMenu`, `.Outside`. Rust: `.color`, `.icon_only`, `.in_menu`, `.outside`. Bulk actions have `color` and `iconOnly` too.
With `form`, a list of fields as in Forms, the UI asks for them first and sends them as the body. Invalid input answers 422.
The fields of such a form are not remote, don't create options and are not hidden. A header action's permission is
`{screen}.action.{name}` too, so its name differs from those of the row's actions. `headerActions` lists only those this visitor may run.

`Deletable()` (Go) and `.deletable(delete)` (Rust) add the action and the bulk action `delete`, which ask first.
`AllowDelete` decides which records may go. Go removes the links of `SelectMany` fields with the record, in one transaction;
in Rust, `delete` does that, such as a function that calls `sync` and then `delete`.

A resource with `view` true has a View button on every row. It shows each field's value as text, with the column of the
same name's look, such as money or a colored badge, and an Edit button when the visitor may update it. Clicking a row opens
its view, or its edit form when there is no view. A row with more than one action shows them in a menu. A new record's form
also has "Create & create another".

## Tables

`filters` is a list of `{key, label, type, options, select, default}`, as fields are. The UI sends what is chosen, also the defaults.
An empty value is no filter. An unknown filter or value answers 422. Filters, search and the screen's own limits all apply together.

| Filter type | Values of `filter.{key}` |
|---|---|
| `select` | One value, or several with `multiple`: a record needs one of them |
| `toggle` | `on` |
| `dates` | Always two days, `2026-01-31`. Either may be empty. Both are included, and days start at midnight UTC |

`perPages` are the sizes a page may have and `perPage` the first one. `sort` is the order without a choice.
`table` has `striped`, `poll` (seconds), `empty` and `emptyDescription`, `iconActions` (icons only) and `textButtons` (written out filter and column buttons), each only when it is set.
`viewButton` and `editButton` change a row's View and Edit buttons: `{label, icon, color, iconOnly, noIcon, inMenu}`, each only when
it is set. Go: `ViewButton(larakit.Button{IconOnly: true})`. Rust: `.view_button(Button { icon_only: true, ..Default::default() })`.

`bulk` are actions for several records, with the keys of `actions`. `can.bulk` of a row says which of them may run on it.
The request is `{ids: [text]}` with at most 500, or `{all: true}` for every record that the address's search and filters find, at most 5000.
Records the visitor may not touch are skipped and counted. All of them refused answers 403, none found 404.
Everything happens in one transaction, on locked rows.

A column's `look` holds how it shows a value. Every key is optional:

| Key | Meaning |
|---|---|
| `format` | `date`, `datetime`, `time`, `since`, `number`, `money`, in the visitor's language and time zone |
| `decimals`, `currency` | For `number` and `money` |
| `cents` | With `money`: the value is in the currency's smallest unit, so the UI divides it by 10 to the power of the currency's decimals |
| `prefix`, `suffix`, `limit`, `tooltip`, `placeholder` | Text around, the longest length, hover text, text for nothing |
| `align`, `noWrap` | `center` or `end`; one line |
| `copyable` | A click copies the value |
| `description` | Small text below, in the cell `{key}:description` |
| `toggleable`, `hidden` | People may hide it; it starts hidden |
| `colors` | For a badge: value to `gray`, `primary`, `info`, `success`, `warning` or `danger` |
| `labels` | For a badge: value to the text it shows. Without it, a badge of a field with options shows their labels |
| `size`, `round` | For a picture |

Column types are `text`, `badge`, `boolean`, `image`, `color` and a plugin's own.

## Forms

`form` of a resource has `items`, `columns` and `width` (`sm`, `md`, `lg`, `xl`, `full`). An item is `{field: key}` or a group:
`{type, heading, description, columns, span, collapsible, collapsed, aside, compact, visibleWhen, items}`, where `type` is
`section`, `fieldset`, `grid`, `tabs` or `tab`. `span` -1 is the whole row. On a narrow screen there is one column.
`tabs` holds only `tab` groups, and a `tab` is only in `tabs`. One tab is shown at a time; a tab with an error opens and is marked.

| Field type | Value |
|---|---|
| `text`, `textarea` | Text. With `look.input` `number` a number, or null |
| `checkbox`, `toggle` | `true` or `false` |
| `select`, `radio`, `buttons`, `checkboxes` | See Selects. A list with `multiple`, which `checkboxes` always has |
| `date` | `2026-01-31` or null |
| `datetime` | `2026-01-31T12:00:00Z` or null, shown in the visitor's time zone |
| `time` | `12:00`, `12:00:30` or null |
| `hidden` | Goes back as it came. It is not secret |
| `file` | A path on a storage disk, or a list of them with `file.multiple`; `""` for none. See Files |

A condition is `{field, values, not}`: the field has one of the values, or any without `values`. All conditions of a list must hold.
`look` has only what is set: `helper`, `hint`, `placeholder`, `prefix`, `suffix`, `hiddenLabel`, `inlineLabel`, `labelAbove`, `autofocus`,
`readOnly`, `required`, `input`, `inputMode`, `autocomplete`, `autocapitalize`, `mask`, `datalist`, `revealable`, `copyable`, `step`, `min`,
`max`, `minLength`, `maxLength`, `rows`, `autosize`, `seconds`, `inline`, `grouped`, `selectAll`, `columns`, `colors`, `onColor`, `offColor`,
`span`. These help the visitor; the form's rules must check the value.

`hiddenOn` and `disabledOn` list `create` and `edit`. The server decides them for each request. A field that is hidden on both is
not in the definition, and its value is never sent. For a field the visitor may not change, a new record gets the default and an
old one keeps its value, whatever was sent. Such a form must be a JSON object that is not empty: otherwise 415 or 422.
If a kept value changes before the write, the answer is 409. A `password` is never sent to the browser and not part of `version`.

## Files

A `file` field has `file: {accept, maxSize, multiple, maxFiles, image}`. `maxSize` is in kilobytes, `accept` lists MIME types such as
`image/png` or `image/*`, or extensions such as `pdf`. The UI uploads each file at once to `uploads/{field}`, which checks the size and
the kind detected from the bytes, stores it under a random name and answers its path as `value`. The form then sends that path.

The server remembers the last 50 paths each visitor uploaded, in the session. A form may only send those and the paths the record
already has; any other path is 422, so nobody can attach another person's file by guessing its path. Only visitors who may create
or update records may upload.

`files/{field}?path&record` sends a file of that field's folder. It is sent only when the record of `record` is one the
visitor may see (the screen's query and record rule), the field is in their edit form and the record has that path, or
when the visitor uploaded the path themselves and may use the field. Anything else is 404. Pictures (PNG, JPEG, GIF, WebP) are shown;
every other file is downloaded. Both come with `Content-Security-Policy: sandbox` and `nosniff`, so an uploaded page can't run.
An `image` column whose value is a path of a `file` field with the same key shows the picture from there.

A file that is replaced or whose record is deleted stays on the disk. Delete it yourself when you need to.

## Selects

A `select` field has `options`, a list of `{value, label, group, description, disabled}`. Only the first two are required.
A value is text, a whole number, true or false, and a form sends it back as that same type. `multiple` sends a list.
`default` is what a new record starts with: text, or a list of texts with `multiple`. How a select works is in `select`:

| Key | What it does |
|---|---|
| `multiple` | Several values, shown as chips |
| `maxItems` | At most this many of them. The server's rules must check it too |
| `searchable` | Search in labels, descriptions and groups |
| `clearable` | A button that empties the field |
| `native` | The browser's own select: no search, no several values |
| `placeholder` | Text of an empty field |
| `remote` | The options come from the server while the user types |
| `create` | `{fields}`, the form that adds an option. Only for visitors who may, and only with `remote` |

A remote select asks `GET {p}/api/{resource}/options/{field}` with `?search=` and gets at most 50 options; `more` says
that there are others. With `?value=1&value=2` it gets the labels of values that are already chosen. Over 200 values
answer 422, a field that is unknown or not remote 404. The options are for those who fill in the form: a visitor who
may create records and change the field there, or update them and change it there. Anyone else gets 403, except for
labels with `&record={id}`: when the visitor may see that record and the field, and every value asked for is one the
record has in the field, its labels are sent. A view page asks so.

`POST {p}/api/{resource}/options/{field}` adds an option and answers 201 `{option: {value, label}}`. Invalid input answers 422,
a visitor who may not 403, a field without `create` 404. The option stays when the record is not saved after all.

A select of a belongs-to-many relationship has `multiple` and `remote`. Its value lists the linked keys in order, and the
links count for `version`. The record and its links are written in one transaction. Go: `SelectMany` and `Related`.
Rust: `select_many`, and the form's `create` and `update` call `sync`. Delete a record's links with the record.

The options only help the visitor. The form's rules must check the value, also that the visitor may choose it.

## Dashboard

`dashboard` in the panel definition lists the widgets this visitor may see, in order. It may be empty.
Each widget is loaded on its own, so a slow or broken one does not hold up the others.
`poll` is how many seconds later to ask again; 0 means never, otherwise it is at least 5.
`dates` in the panel definition turns the date filter on: a whole number from 1 to 366, the days that it starts with. 0 is off.
Then a widget is asked with `?from=YYYY-MM-DD&to=YYYY-MM-DD`. Both days count, and days start at midnight UTC. Send both or
neither: neither means the last `dates` days. A wrong date, a first day after the last, a year outside 1970 to 9000 or a
range over 10 years (3660 days) answers 422. With `dates` 0 both are ignored. Each widget decides whether it uses the dates.
The UI keeps the filter and the title itself, so they also work when a plugin replaces `dashboard`.

An unknown widget answers 404, one the visitor may not see 403. `panel`, `dashboard` and `plugins` can't be resource names.

| Type | Answer |
|---|---|
| `stats` | `{stats: [{label, value, note, screen, href, icon, color, chart}]}`. `value` is a number or text. `color` is a tone or empty and colors `note` and `chart`, a list of finite numbers drawn as a small line. The text may be empty |
| `bar`, `line`, `column`, `doughnut` | `{points: [{label, value, href}]}`. `value` is a finite number, for `doughnut` not below zero. `href` may be empty |
| `bar`, `line`, `column` with series | `{labels: [...], series: [{label, values: [...]}]}`. At most 4 series, each with one finite number per label |
| `list` | `{columns: [{key, label, type}], rows: [{id, cells}]}` |

A list loads its relationships up front (rule 9) and never has more rows than its limit. A `doughnut` past 4 slices
shows the smallest together as "Other"; its table shows each one.

A widget in the panel definition also has `screen` and `links`. With a `screen` that the visitor may see, a list's rows
open their records there. `links` are `[{label, href}]` at the widget's top corner, such as "View all".

An `href` is an address in the panel, such as `orders/12`, or one starting with `http:`, `https:`, `mailto:`, `/` or `#`.
A screen's address can choose what its table starts with: `orders?search=ada&sort=-total&filter.status=pending`. Filters
take `filter.{key}` as in the table's request, repeated for many values; unknown keys and sorts are ignored.

## Pages of the panel

`pages` in the panel definition lists the pages this visitor may open, in the order of the menu, after the screens.
A page of the panel has `{name, label, icon, group, description, actions, widgets, form}`; a plugin's page has `type` in place
of `name` (see Pages under Plugins). A page of the panel lives at `#/{name}`. Its name shares one list with the
resources, so the two never meet.

`widgets` are as in `dashboard`, and each is asked at `{p}/api/{page}/widgets/{widget}`, without dates. `actions` are as
`headerActions` of a resource, and run with a POST to `{p}/api/{page}/actions/{action}`. After one runs, the UI asks
the widgets again. A page the visitor may not open answers 403 at both addresses, as does a widget or an action they
may not use; an unknown one answers 404.

A page may have a `form`: `{fields, canSave}`, with fields as in an action's form. `GET {p}/api/{page}/form` answers
with `{values}`, the values it starts with; a secret field starts empty. `POST {p}/api/{page}/form` sends every field,
answers with `{message}`, or 422 with `errors` by field. Saving needs the permission `page.{name}.save`; without it,
`canSave` is false, the form is read only and the POST answers 403. A page without a form answers 404 at both.
Go: `Form(NewPageForm(load, save, fields...))`, Rust: `.form([fields], load, save)`.

## Pages of a record

A resource may have `pages`, as pages of the panel without `form`, which the visitor may open for each record. One lives
at `#/{resource}/{id}/{page}`, and the UI lists them in the ⋮ menu of each row. Its widgets are asked at
`{p}/api/{resource}/{id}/pages/{page}/widgets/{widget}` and its actions run with a POST to
`{p}/api/{resource}/{id}/pages/{page}/actions/{action}`. The record is found as for `GET {p}/api/{resource}/{id}`, so one
the visitor may not see answers 404. The permissions are `{resource}.page.{page}` and `{resource}.page.{page}.action.{action}`.
A page's name is not `edit` or `new`.

## Plugins

A plugin has a `larakit.json` (see `plugin.schema.json`) and code for Go, Rust or both. It may bring
screens, widgets, pages, theme presets, requests under `{p}/api/plugins/{id}` and browser components.
A panel checks its plugins when the application starts. A wrong manifest, a missing file, another
protocol version or an unknown component type stops the application.

Names that a plugin brings start with its id: component `stars/average`, preset `stars/night`.
A custom component may have `props`, an object from the server.

`plugins` in the panel definition lists `{id, name, version, script, style}`. The last two are paths, or empty.
The script is a JavaScript module. Its default export is called once with:

| Name | What it is |
|---|---|
| `version` | 1 |
| `React` | The panel's React. Don't bundle another |
| `column(name, component)` | Gets `{value, row, props}` |
| `field(name, component)` | Gets `{id, value, onChange, invalid, describedBy, props}`. Values are text |
| `widget(name, component)` | Gets `{data}`, what the widget's server code answered |
| `page(name, component)` | Gets `{data, path, href, reload}`, see Pages |
| `bar(name, component)` | A button in the topbar. Gets `{place}`, `topbar` or `side`, see Topbar |
| `api(path, {method, body, signal})` | Asks one of the plugin's own routes, such as `/hello`, and sends the CSRF token. Fails with `status`, `message` and `errors` |
| `replace(part, component)` | Replaces a part of the UI, see below |

A plugin that fails to load, or takes over 10 seconds, is named on the page and the rest works.
If a component breaks, a column shows its value, a field becomes a text input and a widget or page shows a message.

A plugin's text files (such as `.js` and `.css`) are sent with gzip when the browser accepts it and that makes
them at least a tenth smaller. The panel compresses a file when somebody first asks for it.

A plugin is not a sandbox: on the server it can do whatever the application can, and in the browser
whatever the visitor can. Permissions in the manifest inform people, they don't limit code.

`larakit plugin new <id>` (in `cli`, needs Node 20.11) creates a plugin, `larakit plugin test` tests one:
the manifest, that the script adds exactly what the manifest lists, that components survive odd values,
and `go vet`, `go test` and `cargo test`. Call the plugin's `Check()` (Go) or `check()` (Rust) in a test,
so that a panel's own checks run too. Put examples in `larakit.test.json`:
`columns` and `fields` have `{name: [{value, props}]}`, `widgets` has `{name: [data]}` and `pages` has
`{name: [{data, path}]}`. Without examples a widget or page is not drawn, and `api` never answers.

After that it opens the plugin in a Chrome, Chromium or Edge on this computer, in Larakit's real UI with a pretend server.
It shows every component with the same values and examples, light on a computer and dark on a phone, and leaves it again.
Errors, fields the keyboard can't reach and requests without the CSRF token fail. Text that is hard to read, sideways
scrolling, controls without a name, double ids and requests to other sites are named. The browser has an empty profile and
reaches this computer only. Without a browser this part is skipped; `LARAKIT_BROWSER` says where one is, `--skip browser`
leaves it out. `api` in `larakit.test.json` is what the plugin's own routes answer: `{"GET /about": {...}}`. Other requests fail with 503.

`larakit.browser.mjs` holds tests of your own: `export default (test) => { test('name', async (tools) => {...}) }`.

| Tool | What it does |
|---|---|
| `column`, `field`, `widget`, `page` `(name, example, {width, height, mode})` | Opens a component. The example is `{value, props}`, `{value, props}`, `{...data}` or `{data, path}` |
| `click(selector)`, `fill(selector, value)`, `press(key)` | What a person does. A covered element can't be clicked |
| `wait(selector)`, `see(text)` | Waits up to 3 seconds |
| `text`, `value`, `count` `(selector)`, `attribute(selector, name)`, `eval(function, ...args)` | Reads the page |
| `answer('POST /thanks', body, status)`, `requests()` | What the plugin's routes answer, and what was asked |
| `save()` | Presses Save and gives back what was sent |

A field's control has the id `f-` and its name, such as `#f-stars`. A test stops after 20 seconds.

`plugins/stars` is the example. `npm run build` copies it to both test applications, `go/internal/testapp` and `rust/tests/testapp`.

### Pages

A plugin lists its page components in `pages` and adds the pages in its server code. `pages` in the panel definition
has `{type, label}` for each page this visitor may open, such as `stars/ratings`. They follow the screens in the menu.
A page without permission answers 403, an unknown one 404. The permission covers the page and its data, not the
plugin's own routes: those check for themselves. Routes below `{p}/api/plugins/{id}/pages` are Larakit's.

A page lives at `#/stars/ratings`. What follows, as in `#/stars/ratings/42`, is its `path`, here `42` (empty without one).
It is as in the address, so encode what you put in. `href('42')` makes such a link, `href()` the page's own.
The component starts anew when the path changes. `data` is loaded when the page is opened and on `reload()`.
Larakit draws the title, loading and errors.

### Replacing parts

A plugin that lists a part in `replaces` may draw it. Two plugins that replace the same part stop the application.
Every component also gets `Default`, Larakit's own, so it can wrap it: `({ Default, ...props }) => h(Default, props)`.
If the component breaks, `Default` is shown.

| Part | Gets |
|---|---|
| `nav` | `{name, items: [{name, label, href, current, icon, group}], layout, mode, onMode, rail, logo, logoDark, collapsible}`. Larakit has its own theme button. A replaced menu is never narrowed (`rail`). Without `onMode` the mode is fixed |
| `topbar` | `{start, Tools}`. `start` is the menu or its button, `<Tools />` everything at the end |
| `table` | `{resource, columns, rows, loading, actions, sort, onSort(key), onEdit(id), onView(id), onAction(id, name), Cell, selected, onSelect(ids), empty, striped, iconActions, viewButton, editButton}`. `onView` is there only with `view`. Use `<Cell column row>`. `row.can` says which buttons to show |
| `form` | `{resource, id, fields, Field, layout}`. Use `<Field name>`. `id` is null for a new record |
| `dashboard` | `{widgets, Widget}`. Use `<Widget name>` |
| `loading` | `{kind, widgetType, columns}` where `kind` is `panel`, `table`, `form`, `widget`, `page` or `inline` |
| `empty` | `{heading, description, resource}` rendered when a table has no matching rows |

Search, pages, saving, errors and edit conflicts stay with Larakit. The server checks every request, whatever a component shows.

## Topbar

`layout.topbar` is `on` or `off`. Without it, its buttons and the user menu are at the bottom of the side menu.
From left to right: the menu button, plugins' `bars`, `links`, the bell, the user menu.

| Key | Meaning |
|---|---|
| `user` | `{name, detail, avatar}` or null. Then there is no user menu, and the theme has a button of its own |
| `userMenu`, `links` | `{label, href, icon, post}`. `href` starts with `/`, `#/` or `https://`. `post` sends a POST with the CSRF token, then follows a redirect, shows `message` or loads the page again. A panel that signs people out ends `userMenu` with `Log out`, a POST to `{path}/logout` |
| `notifications` | `{poll}` in seconds, or null for no bell |
| `logo`, `logoDark`, `icons` | Paths on this site. Own icons: a name and an SVG path, 24 by 24 |

A notification is `{id, title, body, icon, color, href, at, read}`. At most 100 are sent. The application decides whose they are.
`icon` and `group` of a resource and a page are for the menu; an action has `icon` too. An unknown icon stops the application.

A plugin lists `bars` and adds them with `bar(name, component)`. The component gets `place`, `topbar` or `side`. The class `tool` makes it look like the others.

## Permissions

Every check asks one function, `Panel.Can` in Go and `Panel::can` in Rust, by name. Without it, everything is allowed. The rules in code are asked too: both must agree.

| Name | Opens |
|---|---|
| `{screen}.view` | The screen in the menu and every address of it |
| `{screen}.create`, `{screen}.update` | The form, and adding an option to a select. Only with a form |
| `{screen}.action.{name}` | One action, and the bulk action of the same name |
| `{screen}.bulk.{name}` | A bulk action without an action of the same name |
| `page.{page}` | A page of the panel, its widgets and its buttons |
| `page.{page}.action.{name}` | One button of a page of the panel |
| `page.{plugin}/{page}` | A plugin's page |
| `widget.{name}` | A dashboard widget |
| `notifications` | The bell |

A screen nobody may see is left out of `resources`. Its addresses answer 403; a record that `AllowViewRecord` hides answers 404.
A plugin's own requests check for themselves. Both test suites fail when a new address answers without asking.

Roles are optional and take the place of `can`: `Panel.Roles` in Go, `Panel::roles` in Rust. They keep roles in the tables
`larakit_roles`, `larakit_role_permissions` and `larakit_role_users`, read once per request. A visitor without a role sees an
empty panel. A super admin, decided in code, has every permission but still follows the rules in code.
If the permissions can't be read, nothing is given. A role that is given or taken counts from the next request.
The panel brings the migration of these tables itself, only when roles are on. `larakit install` and
`larakit roles install` / `roles remove` write and remove the setting; removing it keeps the tables and rows.

With the Roles screen on, `/api/panel` has `roles: {icon}`, and these addresses need the `roles` permission:
`GET`/`POST {p}/api/roles`, `PUT`/`DELETE {p}/api/roles/{role}`, `GET {p}/api/roles/people?q=` (people to choose),
`GET`/`POST {p}/api/roles/{role}/users`, `DELETE {p}/api/roles/{role}/users/{user}`, and
`GET {p}/api/roles/person?id=` with `{person: {id, name, detail}, super, roles: [{name, label, permissions}]}`: what
someone can do and why. `super` is true for an id among the super admins in code, and for the visitor when the check in
code says so; for anyone else such a check can't be asked. See `conformance/roles.json`.

A preview shows the panel as a role sees it. The UI sends `X-Larakit-As: {role}` with every API request. It counts
only when the visitor may use the Roles screen and has every permission of that role; otherwise it is ignored. Then
the visitor has exactly that role's permissions and is not a super admin, `/api/panel` has
`preview: {role, label}` (otherwise `null`), and every API request other than `GET` and `HEAD` answers 403 with a
`message`, so nothing is saved. Rules in code that look at who the visitor is still see the visitor.

## Layout

`layout` in the panel definition has `nav` (`side`, `top`), `topbar` (`on`, `off`), `width` (`full`, `narrow`), `form` (`dialog`, `drawer`, `page`), `groups` (`fixed`, `collapsible`) and `loadingDelay` (`0`..`10000` ms, default `150`). With `collapsible`, a click on a heading of the side menu folds its group away, and
browser remembers it. The narrow menu and the top menu show every group.
With `page`, forms are pages of their own: `#/{resource}/new`, `#/{resource}/{id}` to view and `#/{resource}/{id}/edit`. A new record
opens for editing once it is saved; an edited one stays open with what was saved.
The first of each is the default.

## Localization

`/api/panel` optionally includes `locale` (BCP/Filament code such as `"en"`, `"tr"`, `"pt_BR"` or `"ar"`), `dir` (`"ltr"` or `"rtl"`), and `messages` (a key-value translation map). See `locales.json` for all 64 bundled languages and the 5 default RTL locales (`ar`, `ckb`, `fa`, `he`, `ur`). Backends set `lang` and `dir` on `<html>`, translate `userMenu`'s log-out item via `messages["nav.logout"]`, and emit `data-loading-delay` on `#larakit` so the UI delays loading placeholders until that threshold elapses.

## Theme

`theme` in the panel definition has `preset`, `mode`, `tokens`, `light`, `dark` and `stylesheets`.
Names are in `theme.json`. The UI turns a token into the CSS variable `--lk-<token>`.
Order, last wins: preset, `tokens`, `light` or `dark`, stylesheets.
The parts of the UI have a stable `data-lk` attribute for custom CSS. `nav-item`, `main`, `column`, `cell`, `field` and
`widget` also have `data-name`, such as `[data-lk="cell"][data-name="title"]`. Both are public API.
A stylesheet must be a path on the same site. A visitor may pick light or dark unless `mode` is fixed.

`conformance/cases.json` holds requests that every backend must answer the same way,
against the data of the test applications: 30 posts titled `Post 01` to `Post 30`;
odd ones `draft`, even ones `published`. `Post 30` is by `Linus` in group `release`, all others by
`Ada` in group `news`. `group` is a reserved word in SQL on purpose. Cases run in order.
A case may `save` a value from its answer under a name. Paths and headers may then use it as `$name`,
and a body or expected value that is exactly `"$name"` becomes the saved value, keeping its type.
No saved name may start with another one.

Both test suites use SQLite in memory unless `LARAKIT_TEST_DATABASE_URL` is set, such as
`postgres://user@127.0.0.1/larakit_test` or `mysql://user@127.0.0.1/larakit_test`.
Give it an empty database used for nothing else: tests delete what is in it.
`conformance/race.py` checks simultaneous edits against a running test application, such as `go run ./internal/testapp serve`
after `migrate`.
