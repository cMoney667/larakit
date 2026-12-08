---
title: Editing records
description: Where a record's form opens, and what happens when two people edit it or a session ends.
---

# Editing records

## Where forms open

Every form has an address of its own. For the posts screen:

| Address | What it shows |
| --- | --- |
| `/admin/posts/create` | The form for a new post. |
| `/admin/posts/7/edit` | The form of post 7. |
| `/admin/posts/7` | The view of post 7, or its form when the screen has no view. |

The New and Edit buttons go to these addresses, so the browser's Back button closes the form, and an address can be
shared or opened in a new tab. Where the form is drawn is a setting of the whole panel:

| Setting | Where the form opens |
| --- | --- |
| `dialog` | In a dialog in the middle of the page, over the list. This is the default. |
| `drawer` | In a drawer at the side of the page, over the list. |
| `page` | On a page of its own, in place of the list. |

<!-- go -->
Set it with `Layout` in the panel, in `admin/admin.go`:

```go fragment
Layout: larakit.Layout{Form: "drawer"},
```
<!-- /go -->
<!-- rust -->
Set it with `.layout` on the panel, in `src/admin.rs`:

```rust fragment
.layout(Layout {
    form: "drawer".into(),
    ..Layout::default()
})
```
<!-- /rust -->

See [themes and layout](../styling/themes-and-layout.md#where-forms-open) for the other layout settings. The forms of a
[relation manager](relation-managers.md) always open in a dialog, since they belong to the record's page.

When someone closes a form with changes in it, the panel asks before it throws them away. When the form is a page of
its own, the browser also asks before the tab closes or another site loads.

After a save, the panel goes back to the list, with its search, sort, filters and page as they were, and shows
"Saved." or "Created." at the bottom of the screen.

## When two people edit one record

Two people may open the same record and both press Save. Larakit makes sure that neither of them overwrites the other
without noticing.

The form remembers the version of the record that it showed. When it is saved, the server compares that version with
the record in the database, inside a transaction that locks the row. If someone else saved in between, nothing is
written. Instead, the form:

- takes the other person's values for every field that this person didn't change,
- keeps this person's values for the fields they did change,
- marks each field that both changed, with what the other person saved and a "Use theirs" button.

Then it says that someone else changed the record, and nothing is saved until the person checks the form and presses
Save again. This works for every screen. You don't add a version column or write any code.

## When the session ends while someone types

A session may end while a form is open, such as when it times out or someone signs out in another tab. When the form
is sent, the panel doesn't throw the work away or leave the page. It shows a message that the person was signed out,
and keeps everything they typed. When the panel has a sign-in page, the message has a link to it, which opens in a
new tab. The person signs in there, comes back and presses the button again. See [signing in](../configuration/sign-in.md).

A form that stayed open for a long time may have an old CSRF token. The panel gets a new one and sends the form once
more by itself, so the form still saves.
