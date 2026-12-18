---
name: larakit-forms-and-fields
description: Complete reference for all 21 Larakit form fields (TextInput, Select/SelectFrom/SelectMany/SelectSearch, RichEditor, MarkdownEditor, CodeEditor, TagsInput, KeyValue, Repeater, Slider, OneTimeCode, FileUpload, etc.), all 6 layout groups, conditional rules, and Rust form_with_request.
---

# Larakit Forms & Fields

## 1. Wiring a Form to a Resource

### Go (`Resource.Form[In]`)
```go
posts.
	FormColumns(2).
	FormWidth("lg").
	Form(func(in PostInput, m *models.Post) {
		m.Title = in.Title
		m.Status = in.Status
		m.Tags = larakit.Related[models.Tag](in.Tags)
	},
		larakit.TextInput("title").Required().SpanFull(),
		larakit.Select("status").Choices(
			larakit.Choice{Value: "draft", Label: "Draft"},
			larakit.Choice{Value: "published", Label: "Published"},
		).Default("draft"),
	)

// fill may be nil: Larakit copies each field of In to the model's field of the same name.
categories.Form[models.CategoryInput](nil,
	larakit.TextInput("name").Required(),
	larakit.TextInput("slug").Required(),
)
```

**Go `fill` is optional** (`Form[In](nil, items...)`). After validation, on create and edit, each exported field of `In`
is copied to the model's top-level field whose column (`db` tag or snake_case Go name, as column keys resolve) is the
`In` field's `json` name (or, untagged, the column its Go name makes); untagged embedded structs of `In` are walked.
Types: assignable (same type), `T` → `*T` (a new pointer), or `*T` → `T` (`nil` copies the zero value). `Panel.Check`
fails, saying to write `fill`, for a field with no model field of the same name and type
(`larakit: posts: PostInput.Password has no field of the same name and type in Post; write fill to copy it`), a
`SelectMany` field or a model field with a `model:"..."` tag (relationship: `...is for a relationship, which is not
copied by itself; write fill to set it (with larakit.Related)`), and a `.Password()` field (`...is a password, which is
not copied by itself; write fill to hash it`). The roles field is skipped. Write `fill` for relations, hashing and
derived values. Page forms (`NewPageForm`) always take `save`.

**`larakit:doctor` checks a Go `fill`**: it calls it once with every field of `In` set non-zero and a zero model, and
warns for each `In` field whose same-named model field stays zero
(`larakit: posts: fill never copies PostInput.Slug to Post.Slug`); a panic is a warning too
(`larakit: posts: fill couldn't be checked: it panicked when every field of PostInput was set: ...`). Warnings don't
change the exit code. So `fill` must have no side effects. Rust has no such check (`create!` names every column).

### Rust (`Resource::form` & `Resource::form_with_request`)
Use `items![...]` when mixing fields and layout groups (`section`, `tabs`, `grid`, etc.), or a plain `[...]` array for flat fields. Use `form_with_request` when `create` or `update` needs `&Request` (e.g. for `larakit::user_id(req)` or `larakit::tenant_id(req)`):

```rust
use larakit::{items, section, text_input, select};

posts
    .form_columns(2)
    .form_width("lg")
    .form_with_request(
        items![
            section("Post", [
                text_input("title", "Title", |p: &Post| p.title.clone()).required().span_full(),
                select("status", "Status", &["draft", "published"], |p: &Post| p.status.clone())
                    .default_value("draft"),
            ])
        ],
        |req, input: PostInput| async move {
            let uid = larakit::user_id(req).unwrap_or("0").parse().unwrap_or(0);
            create!(Post { user_id: uid, title: input.title, status: input.status }).await
        },
        |_req, mut post: Post, input: PostInput| async move {
            update!(post { title: input.title, status: input.status }).await?;
            Ok(post)
        },
    )
```

**The input must take every field.** `Panel.Check` / `panel.check()` fails when `In` has no field for a form field's key
(resource forms and page forms), because what is typed in it would never be saved. Go matches the `json` tag, or the Go
name when there is none (`Title string` takes `"Title"`, not `"title"`); Rust matches the serde name (after `rename` /
`rename_all`; an input with `#[serde(flatten)]` is not checked). Fields disabled on both forms (`Disabled()` /
`.disabled()`) and the roles field are skipped.

---

## 2. All 21 Field Types

| Field Type | Go Constructor | Rust Constructor | Key Modifiers |
|---|---|---|---|
| `text` | `TextInput(k)` | `text_input(k, l, r)` | `Email`, `Tel`, `URL`, `Search`, `Numeric`, `Integer`, `Color`, `Password`, `Revealable`, `Copyable`, `Mask`, `Datalist`, `Prefix`, `Suffix`, `Min`, `Max`, `Step`, `MinLength`, `MaxLength`, `Autocomplete`, `Autocapitalize`, `InputMode` |
| `textarea` | `Textarea(k)` | `textarea(k, l, r)` | `Rows(n)`, `Autosize()`, `MinLength`, `MaxLength` |
| `select` | `Select(k)` | `select(k, l, opts, r)` | `Choices`, `Searchable`, `Multiple`, `MaxItems`, `Clearable`, `Native`, `AsCheckboxes` |
| `select` (remote) | `SelectSearch`, `SelectFrom`, `SelectMany` | `select_search`, `select_from`, `select_many` | `Creating` + `AllowCreating`, `Multiple`, `MaxItems`, `Clearable` |
| `radio` | `Radio(k)` | `radio(k, l, opts, r)` | `Choices`, `Inline`, `Columns`, `Boolean`/`yes_no` |
| `checkbox` | `Checkbox(k)` | `checkbox(k, l, r)` | `LabelAbove`, `Default`/`default_value` |
| `checkboxes` | `CheckboxList(k)` | `checkbox_list(k, l, opts, r)` | `SelectAll`, `Columns`, `Searchable`, `Choices`, `ConfirmChanges` (Rust `confirm_changes`); choices with `Group` show grouped boxes |
| `toggle` | `Toggle(k)` | `toggle(k, l, r)` | `OnColor`, `OffColor`, `LabelAbove` |
| `buttons` | `ToggleButtons(k)` | `toggle_buttons(k, l, opts, r)` | `FullWidth`, `Grouped`, `Solid`/`Soft`/`Outline`, `Size`, `Colors`, `Boolean`/`yes_no`, `Choice.Icon` |
| `date` | `DatePicker(k)` | `date_picker(k, l, r)` | `Min`, `Max` (format `YYYY-MM-DD`) |
| `datetime` | `DateTimePicker(k)` | `date_time_picker(k, l, r)` | `Min`, `Max` (UTC RFC3339, localized in browser) |
| `time` | `TimePicker(k)` | `time_picker(k, l, r)` | `Seconds`, `Min`, `Max` |
| `file` | `FileUpload(k)` | `file_upload(k, l, r)` | `Image`, `Directory`, `Disk`, `Accept`, `MaxSize` (KB), `Multiple`, `MaxItems`, `KeepFiles` |
| `rich` | `RichEditor(k)` | `rich_editor(k, l, r)` | `Toolbar(...)`, `MinHeight(px)`, `MaxHeight(px)` |
| `markdown` | `MarkdownEditor(k)` | `markdown_editor(k, l, r)` | `MinHeight(px)`, `MaxHeight(px)` |
| `code` | `CodeEditor(k)` | `code_editor(k, l, r)` | `Language("go")`, `Wrap()`, `Rows(n)` |
| `tags` | `TagsInput(k)` | `tags_input(k, l, r)` | `Separator(",")`, `Suggestions(...)`, `MinItems(n)`, `MaxItems(n)`, `Tone(color)` |
| `keyvalue` | `KeyValue(k)` | `key_value(k, l, r)` | `KeyLabel`, `ValueLabel`, `KeyPlaceholder`, `ValuePlaceholder`, `AddLabel`, `DisableEditingKeys`, `DisableEditingValues`, `Reorderable` |
| `repeater` | `Repeater(k, "", fields...)` | `repeater(k, l, fields, r)` | `Table()`, `Collapsible()`, `Collapsed()`, `Cloneable()`, `Reorderable()`, `ItemLabel(key)`, `MinItems(n)`, `MaxItems(n)`, `AddLabel(s)`, `Columns(n)` (no nested repeaters or files) |
| `slider` | `Slider(k)` | `slider(k, l, r)` | `Min`, `Max`, `Step`, `Range()`, `Marks()`, `Tone(color)` |
| `otp` | `OneTimeCode(k)` | `one_time_code(k, l, r)` | `Length(2..12)`, `Numeric()`, `SubmitOnCompletion()` |
| `hidden` | `HiddenField(k)` | `hidden_field(k, r)` | Server-validated via input struct |
| plugin | `CustomField("stars/stars", k)` | `custom_field("stars/stars", k, l, r)` | `Props(map)` / `.props(json!(...))`; kind is `plugin/name`, a field the plugin's `larakit.json` lists (`fields`); the panel refuses to start otherwise |

**Go labels.** A field is made from its key alone, and its label from the key (`published_at` is "Published at"), translated
through the panel's text `labels.<key>`. `.Label("...")` replaces it and is shown as written; the label is in `Field.Text`.
`Repeater`, `SelectFrom`, `SelectMany` and `SelectSearch` take a label before their other arguments, where `""` means
"made from the key". Give `Select`, `Radio`, `ToggleButtons` and `CheckboxList` their options with
`.Choices(larakit.Choice{Value: "draft", Label: "Draft"})`. Texts after the key are the deprecated form, gone in 0.7.0:
the first is the label, so never write `Select("status", "draft", "published")`.

### Common Field Modifiers
- Labels & Help: `.Required()`, `.Helper(...)`, `.Hint(...)`, `.Placeholder(...)`, `.HiddenLabel()`, `.InlineLabel()`, `.LabelAbove()`, `.Autofocus()`, `.ReadOnly()`, `.Default(...)` (`.default_value(...)`), `.Span(n)`, `.SpanFull()`.

### Select Relations & Inline Option Creation (`SelectFrom` / `SelectMany` / `Creating`)

```go
// Go
larakit.SelectFrom[models.User]("user_id", "Author", "name", nil).
	Creating(func(ctx context.Context, in AuthorInput) (larakit.Choice, error) {
		u := models.User{Name: in.Name}
		if err := model.Create(ctx, &u); err != nil {
			return larakit.Choice{}, err
		}
		return larakit.Choice{Value: u.ID, Label: u.Name}, nil
	}, larakit.TextInput("name").Required())

larakit.SelectMany[models.Tag]("tags", "", "name", nil).AsCheckboxes()
```

```rust
// Rust
select_from("user_id", "Author", User::query, User::name, |p: &Post| p.user_id)
    .creating([text_input("name", "Name", nothing).required()], |in_: AuthorInput| async move {
        let u = create!(User { name: in_.name }).await?;
        Ok(Choice::new(u.id, u.name))
    })

select_many("tags", "Tags", Tag::query, Tag::name, |p: &Post| {
    p.tags.iter().map(|t| t.id).collect()
}).as_checkboxes()
```

### Repeater (Card & Table Modes)

```go
// Go
larakit.Repeater("items", "Line Items",
	larakit.TextInput("sku").Label("SKU").Required(),
	larakit.TextInput("qty").Integer().Default(1),
).Table().Reorderable().Cloneable().MinItems(1).MaxItems(10).AddLabel("Add line")
```

```rust
// Rust
repeater("items", "Line Items", [
    text_input("sku", "SKU", nothing).required(),
    text_input("qty", "Qty", nothing).integer().default_value(1),
], |o: &Order| o.items.clone())
    .table()
    .reorderable()
    .cloneable()
    .min_items(1)
    .max_items(10)
    .add_label("Add line")
```

---

## 3. Layout Groups

Available in both Go and Rust (`Form` and `Infolist` share `Section`, `Fieldset`, `Grid`, `Tabs`/`Tab`, `Callout`; `Wizard`/`Step` is forms-only):

| Group | Go | Rust | Modifiers |
|---|---|---|---|
| `Section` | `larakit.Section(heading, items...)` | `section(heading, items)` | `Description`, `Icon`, `Columns`, `Span`, `SpanFull`, `Collapsible`, `Collapsed`, `Aside`, `Compact`, `VisibleWhen`, `HiddenWhen` |
| `Fieldset` | `larakit.Fieldset(label, items...)` | `fieldset(label, items)` | `Columns`, `Span`, `SpanFull`, `VisibleWhen`, `HiddenWhen` |
| `Grid` | `larakit.Grid(cols, items...)` | `grid(cols, items)` | `Span`, `SpanFull`, `VisibleWhen`, `HiddenWhen` |
| `Tabs` / `Tab` | `larakit.Tabs(larakit.Tab(label, items...)...)` | `tabs([tab(label, items)...])` | `Tab`: `Icon`, `Badge`, `BadgeColor`, `Columns`, `VisibleWhen`, `HiddenWhen` |
| `Callout` | `larakit.Callout(heading)` | `callout(heading)` | `Description`, `Icon`, `Color`, `Span`, `SpanFull`, `VisibleWhen`, `HiddenWhen` |
| `Wizard` / `Step` | `larakit.Wizard(larakit.Step(heading, items...)...)` | `wizard([step(heading, items)...])` | `Wizard`: `Skippable`; `Step`: `Description`, `Icon`, `Badge`, `BadgeColor`, `Columns` |

---

## 4. Conditional Rules & Server-Side Field Guards

- **Browser-reactive conditions** (UI UX only — always validate on server too):
  - Go: `.VisibleWhen("type", "article")`, `.HiddenWhen("type", "note")`, `.RequiredWhen("status", "published")`, `.DisabledWhen("locked", "true")` (omit values to check "any non-empty value").
  - Rust: `.visible_when("type", "article")`, `.hidden_when("type", ["note", "draft"])`, `.required_when("status", FILLED)`, `.disabled_when("locked", "true")`.
- **Form mode & server-enforced guards:**
  - `.HiddenOn(larakit.Create)` / `.hidden_on(CREATE)`, `.VisibleOn(larakit.Edit)` / `.visible_on(EDIT)`, `.Hidden()` / `.hidden()`.
  - `.DisabledOn(larakit.Edit)` / `.disabled_on(EDIT)`, `.Disabled()` / `.disabled()`.
  - `.AllowSee(fn)` / `.allow_see(fn)` and `.AllowChange(fn)` / `.allow_change(fn)` — **server-enforced** via `guard` so forbidden/disabled fields cannot be tampered with in JSON payloads.

---

## 5. Where Forms Open, Saving, and Your Own Components

- **Addresses (0.5, real Inertia pages):** `/admin/posts/create` (new), `/admin/posts/7/edit` (edit), `/admin/posts/7` (view, or the form when the screen has no view). The browser's Back button closes the form; addresses can be shared.
- **Where it is drawn** is a panel setting: Go `Layout: larakit.Layout{Form: "drawer"}`, Rust `.layout(Layout { form: "drawer".into(), ..Layout::default() })`; `dialog` (default), `drawer`, `page`. Relation manager forms always open in a dialog.
- Built in, no code: "Create & create another"; unsaved-changes prompt; edit conflicts (the form keeps the version it showed, the save is checked inside a row lock, and fields both people changed are marked with "Use theirs"); a session that ends while typing keeps the form and links to the sign-in page; an old CSRF token is renewed and the form sent again.
- **Your own component** for one field or group: Go `.Component("posts/Title").Props(map[string]any{"max": 40})`, Rust `.component("posts/Title").props(json!({"max": 40}))` — a `.tsx` file under `resources/js/larakit/components/` (path without `.tsx`). A field's component gets `FieldInputProps` (only the input; Larakit keeps label, helper and error), a group's `SectionProps`; your props arrive as `data`. To change every form, replace the layout parts `form`, `field`, `section`, `tabs`, `modal` or `button` (see `larakit-hooks-and-overrides`). Validation and guards stay on the server.

