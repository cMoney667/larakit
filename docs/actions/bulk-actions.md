---
title: Bulk actions
description: Actions for the records people check in the table.
---

# Bulk actions

A bulk action runs on the records people choose with the checkboxes of the table. They can choose records on the
page, or every record that the search and filters find. The posts screen above has a bulk Publish.

<!-- go -->
`action.NewBulk` makes one, and its function gets the chosen records as a list. It has `Confirm`, `Danger`, `Icon`,
`Color`, `Variant`, `Size`, `IconOnly`, `Authorize` and the options of its question, as a row action does. It has no
form, and no `InMenu` or `Outside`.
<!-- /go -->
<!-- rust -->
`Bulk::new` makes one, and its function gets the chosen records as a list. It has `confirm`, `danger`, `icon`,
`color`, `variant`, `size`, `icon_only`, `authorize` and the options of its question, as a row action does. It has no
form, and no `in_menu` or `outside`.
<!-- /rust -->

What happens when it runs:

- The authorize function decides for each record. The action's function only gets the records it may run on. The
  others are skipped, and the panel says how many.
- Records that the visitor may not see are left out, as if they were not there.
- It all happens in one database transaction, with the records locked, so it happens for all of them or for none.
- People can choose up to 500 records one by one, or every record that the filters find, up to 5000. For more, they
  filter first.

The permission of a bulk action is `{screen}.bulk.{name}`. When the screen has a row action with the same name, as
Publish does in [the screen with actions](overview.md#a-screen-with-actions), the two share the row action's permission, `{screen}.action.{name}`.
