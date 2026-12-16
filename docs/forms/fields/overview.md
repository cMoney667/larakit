---
title: Fields
description: Every kind of form field, and the options that change how it looks and what it accepts.
---

# Fields

A field edits one value of a record in a [form](../overview.md). This page lists every kind of field and its options. How
fields are arranged in sections and tabs, and how a form is saved, is on the [forms](../overview.md) page.

## A form of fields

The products of a shop have a name, an SKU, a price in cents, a stock count, a switch that puts them on sale, and a
photo. Each one gets the field that fits it:

```go
// admin/products.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"

	"app/models"
)

// Products is the screen of the shop's products.
func Products() *larakit.Resource[models.Product] {
	return larakit.For[models.Product]("products", "Products").Icon("package").
		Columns(
			larakit.Text("name", "Name"),
			larakit.Text("sku", "SKU"),
		).
		Form(fillProduct,
			larakit.TextInput("name").Required().MaxLength(100).Autofocus(),
			larakit.TextInput("sku").Label("SKU").Required().Mask("aaa-9999").Placeholder("ABC-1234").Copyable(),
			larakit.TextInput("price").Integer().Min(0).Suffix("cents").Helper("1999 is 19.99."),
			larakit.TextInput("stock").Integer().Min(0),
			larakit.Toggle("active").Label("For sale").OnColor("success").Default(true),
			larakit.FileUpload("photo").Image().SpanFull(),
		).
		FormColumns(2)
}

// fillProduct copies the validated input to the product.
func fillProduct(in models.ProductInput, p *models.Product) {
	p.Name, p.Sku, p.Price, p.Stock = in.Name, in.Sku, in.Price, in.Stock
	p.Active, p.Photo = in.Active, in.Photo
}
```

```rust
// src/admin/products.rs
use larakit::{Resource, file_upload, text, text_input, toggle};
use laravel::model::{create, update};

use crate::models::{Product, ProductInput};

/// The screen of the shop's products.
pub fn products() -> Resource<Product> {
    Resource::new("products", "Products", Product::query)
        .icon("package")
        .columns([
            text("name", "Name", |p: &Product| p.name.clone()),
            text("sku", "SKU", |p: &Product| p.sku.clone()),
        ])
        .form(
            [
                text_input("name", "Name", |p: &Product| p.name.clone())
                    .required()
                    .max_length(100)
                    .autofocus(),
                text_input("sku", "SKU", |p: &Product| p.sku.clone())
                    .required()
                    .mask("aaa-9999")
                    .placeholder("ABC-1234")
                    .copyable(),
                text_input("price", "Price", |p: &Product| p.price)
                    .integer()
                    .min(0)
                    .suffix("cents")
                    .helper("1999 is 19.99."),
                text_input("stock", "Stock", |p: &Product| p.stock)
                    .integer()
                    .min(0),
                toggle("active", "For sale", |p: &Product| p.active)
                    .on_color("success")
                    .default_value(true),
                file_upload("photo", "Photo", |p: &Product| p.photo.clone())
                    .image()
                    .span_full(),
            ],
            create_product,
            update_product,
        )
        .form_columns(2)
}

/// Makes a new product from the validated input.
async fn create_product(input: ProductInput) -> laravel::Result<Product> {
    create!(Product {
        name: input.name,
        sku: input.sku,
        price: input.price,
        stock: input.stock,
        active: input.active,
        photo: input.photo,
    })
    .await
}

/// Changes the product being edited.
async fn update_product(mut product: Product, input: ProductInput) -> laravel::Result<Product> {
    update!(product {
        name: input.name,
        sku: input.sku,
        price: input.price,
        stock: input.stock,
        active: input.active,
        photo: input.photo,
    })
    .await?;
    Ok(product)
}
```

The form has two columns, with the photo across both. The cursor starts in the name. The SKU takes three letters, a
dash and four digits, and has a button that copies it. Price and stock take whole numbers, with the number keyboard
on a phone. A new product starts out for sale.

<!-- go -->
A field is made by a function of the `larakit` package, with its key, and changed by chained methods. Its label is made
from the key, so `published_at` is "Published at", and `.Label(...)` replaces it, as for the SKU above. A label made
from the key is shown in the visitor's language when your application gives it one, such as `labels.published_at`: see
[Labels made from keys](../../configuration/localization.md#labels-made-from-keys). A label written with `.Label(...)`
is shown as it is written.
<!-- /go -->
<!-- rust -->
A field is made by a function of `larakit`, with its key, its label and a closure that reads the value from the
model, and changed by chained methods.
<!-- /rust -->

## Kinds of fields

<!-- go -->
| Function | What it edits |
| --- | --- |
| `TextInput(key)` | A line of text, a number, an email address, a password, a color and more. See [text input](text-input.md). |
| `Textarea(key)` | Several lines of text. |
| `RichEditor(key)` | Formatted text, saved as HTML. See [rich editor](textarea-and-editors.md#rich-editor). |
| `MarkdownEditor(key)` | Markdown text. |
| `CodeEditor(key)` | Source code, with its syntax colored. |
| `Checkbox(key)` | True or false, with a checkbox. |
| `Toggle(key)` | True or false, with a switch. |
| `Select(key)` | One or several of a list. See [selects and relations](../selects/overview.md). |
| `Radio(key)` | One of a few options that are all in sight. |
| `ToggleButtons(key)` | One of a few options that look like buttons. |
| `CheckboxList(key)` | Several of a few options. The value is a list. |
| `TagsInput(key)` | A list of short texts. |
| `KeyValue(key)` | Pairs of a key and a value, both text. |
| `Repeater(key, label, fields...)` | A list of items, each with fields of its own. |
| `Slider(key)` | A number, or a range of two numbers, on a track. |
| `OneTimeCode(key)` | A code, one character per box. |
| `DatePicker(key)` | A day, with a calendar. |
| `DateTimePicker(key)` | A day and a time. |
| `TimePicker(key)` | A time of day. |
| `FileUpload(key)` | A file or a picture. See [file uploads](../file-uploads.md). |
| `HiddenField(key)` | A value that nobody sees. |
| `RolesField()` | A person's roles, with roles in the database. See [permissions](../../users/roles.md#roles-in-a-persons-form). |
| `CustomField(kind, key)` | A value, with a component of a plugin. |

`Select`, `Radio`, `ToggleButtons` and `CheckboxList` get their options with
[`Choices`](../selects/overview.md#choices).

The selects that get their options from the database, `SelectFrom`, `SelectMany` and `SelectSearch`, are on the
[selects and relations](../selects/overview.md) page. They and `Repeater` take a label before their other arguments. With
`""` it is made from the key.
<!-- /go -->
<!-- rust -->
| Function | What it edits |
| --- | --- |
| `text_input(key, label, read)` | A line of text, a number, an email address, a password, a color and more. See [text input](text-input.md). |
| `textarea(key, label, read)` | Several lines of text. |
| `rich_editor(key, label, read)` | Formatted text, saved as HTML. See [rich editor](textarea-and-editors.md#rich-editor). |
| `markdown_editor(key, label, read)` | Markdown text. |
| `code_editor(key, label, read)` | Source code, with its syntax colored. |
| `checkbox(key, label, read)` | True or false, with a checkbox. |
| `toggle(key, label, read)` | True or false, with a switch. |
| `select(key, label, options, read)` | One or several of a list. See [selects and relations](../selects/overview.md). |
| `radio(key, label, options, read)` | One of a few options that are all in sight. |
| `toggle_buttons(key, label, options, read)` | One of a few options that look like buttons. |
| `checkbox_list(key, label, options, read)` | Several of a few options. The value is a list. |
| `tags_input(key, label, read)` | A list of short texts. |
| `key_value(key, label, read)` | Pairs of a key and a value, both text. |
| `repeater(key, label, fields, read)` | A list of items, each with fields of its own. |
| `slider(key, label, read)` | A number, or a range of two numbers, on a track. |
| `one_time_code(key, label, read)` | A code, one character per box. |
| `date_picker(key, label, read)` | A day, with a calendar. |
| `date_time_picker(key, label, read)` | A day and a time. |
| `time_picker(key, label, read)` | A time of day. |
| `file_upload(key, label, read)` | A file or a picture. See [file uploads](../file-uploads.md). |
| `hidden_field(key, read)` | A value that nobody sees. |
| `roles_field(label)` | A person's roles, with roles in the database. See [permissions](../../users/roles.md#roles-in-a-persons-form). |
| `custom_field(kind, key, label, read)` | A value, with a component of a plugin. |

The selects that get their options from the database, `select_from`, `select_many` and `select_search`, are on the
[selects and relations](../selects/overview.md) page.
<!-- /rust -->

## Options of every field

These options work on every kind of field, unless the table says otherwise.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Required()` | Marks the field as required. Your rules must still check it. |
| `Default(v)` | What a new record starts with: a list for a field with several values, true or false for a checkbox. |
| `Placeholder(text)` | Text shown while the field is empty. For a select, it is the text when nothing is chosen. |
| `Helper(text)` | Small text below the field. |
| `Hint(text)` | Small text at the end of the label's line. |
| `Prefix(text)` | Text in front of what people type, such as `https://`. It is not part of the value. |
| `Suffix(text)` | Text behind what people type, such as `EUR`. It is not part of the value. |
| `Min(v)`, `Max(v)` | Limit a number, date or time in the browser. |
| `Step(v)` | The step of a number, such as `0.01`. |
| `MinLength(n)`, `MaxLength(n)` | Limit the length of a text in the browser. |
| `ReadOnly()` | Shows the text without letting people type. It is not a permission. |
| `Disabled()` | Shows the field, but nobody can change it. The server keeps its value. |
| `Autofocus()` | Puts the cursor in this field when the form opens. |
| `Autocomplete(kind)` | The browser's autocomplete, such as `email`, `name` or `off`. |
| `Autocapitalize(kind)` | The capitals of a phone's keyboard, such as `words`. |
| `InputMode(mode)` | The keyboard of a phone, such as `decimal` or `numeric`. |
| `HiddenLabel()` | Hides the label, but not from screen readers. |
| `InlineLabel()` | Puts the label in front of the field instead of above it. |
| `Span(n)` | How many columns of the form the field takes. |
| `SpanFull()` | Makes the field as wide as the form. |
| `AllowSee(f)` | Decides for each request who sees the field. Others can't read or change its value. |
| `AllowChange(f)` | Decides for each request who may change the field. For others it is disabled. |
| `Component(name)` | Draws the field with a React component of your application. See [layout parts](../../styling/layout-parts.md). |
| `Props(map)` | Data for the field's component, or settings for a custom field. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `required()` | Marks the field as required. Your rules must still check it. |
| `default_value(v)` | What a new record starts with: a list for a field with several values, true or false for a checkbox. |
| `placeholder(text)` | Text shown while the field is empty. For a select, it is the text when nothing is chosen. |
| `helper(text)` | Small text below the field. |
| `hint(text)` | Small text at the end of the label's line. |
| `prefix(text)` | Text in front of what people type, such as `https://`. It is not part of the value. |
| `suffix(text)` | Text behind what people type, such as `EUR`. It is not part of the value. |
| `min(v)`, `max(v)` | Limit a number, date or time in the browser. |
| `step(v)` | The step of a number, such as `0.01`. |
| `min_length(n)`, `max_length(n)` | Limit the length of a text in the browser. |
| `read_only()` | Shows the text without letting people type. It is not a permission. |
| `disabled()` | Shows the field, but nobody can change it. The server keeps its value. |
| `autofocus()` | Puts the cursor in this field when the form opens. |
| `autocomplete(kind)` | The browser's autocomplete, such as `email`, `name` or `off`. |
| `autocapitalize(kind)` | The capitals of a phone's keyboard, such as `words`. |
| `input_mode(mode)` | The keyboard of a phone, such as `decimal` or `numeric`. |
| `hidden_label()` | Hides the label, but not from screen readers. |
| `inline_label()` | Puts the label in front of the field instead of above it. |
| `span(n)` | How many columns of the form the field takes. |
| `span_full()` | Makes the field as wide as the form. |
| `allow_see(f)` | Decides for each request who sees the field. Others can't read or change its value. |
| `allow_change(f)` | Decides for each request who may change the field. For others it is disabled. |
| `component(name)` | Draws the field with a React component of your application. See [layout parts](../../styling/layout-parts.md). |
| `props(json)` | Data for the field's component, or settings for a custom field. |
<!-- /rust -->

The options that show, hide, require or disable a field depending on another field or on the form are on the
[forms](../conditional-fields.md) page.

The options of the browser, such as a required mark, a maximum length or a minimum, help people fill in the form.
Anyone can send a request without them, so put every check that matters in your rules too.

## Which option fits which field

Larakit checks the fields when the panel starts, and refuses an option that a field can't use, with a message that
names the field. These are the rules:

<!-- go -->
- Only a text input can have a type (`Email`, `Numeric`, `Password`, `Color` and the others), a mask or a copy button.
- `Revealable` needs `Password`. A password can't be copyable or have a default.
- Only `Textarea` has `Autosize`. Only `Textarea` and `CodeEditor` have `Rows`.
<!-- /go -->
<!-- rust -->
- Only a text input can have a type (`email`, `numeric`, `password`, `color` and the others), a mask or a copy button.
- `revealable` needs `password`. A password can't be copyable or have a default.
- Only `textarea` has `autosize`. Only `textarea` and `code_editor` have `rows`.
<!-- /rust -->
- Spans and columns are from 1 to 12.
- A color is one of the 12 tones.
- Two fields of one form can't have the same key.

The rules for selects and their options are on the [selects and relations](../selects/overview.md) page.
