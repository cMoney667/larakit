---
title: Header actions
description: Buttons above the table that don't belong to one record.
---

# Header actions

An action above the table, next to the New button, is about no record, such as an import or a report.
<!-- go -->
`HeaderAction` makes one, and `HeaderAsk` makes one with a form. The function gets no record.
<!-- /go -->
<!-- rust -->
`Action::new` makes one, and `Action::ask` makes one with a form, both on `()`, the model of no record. The function
gets `()`.
<!-- /rust -->

Their permissions are `{screen}.action.{name}`, as for the actions of a row, so their names must differ from those.
