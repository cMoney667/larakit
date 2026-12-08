---
title: Dates and times
description: Pickers for a date, a time or both.
---

# Dates and times

The pickers show a calendar or a clock and send text in a fixed form, so your input can read it.

<!-- go -->
| Function | Sends | Notes |
| --- | --- | --- |
| `DatePicker` | `2026-01-31` | The column is a `time.Time`, a `date.Date` or text. |
| `DateTimePicker` | `2026-01-31T12:00:00Z` | Shown in the visitor's time zone, sent in UTC. |
| `TimePicker` | `12:00`, or `12:00:30` with seconds | |

`Seconds()` lets people choose the seconds of a time. `Min` and `Max` limit the days or times people can choose, in
the same form as the value. Larakit writes a `time.Time` in the right form by itself.
<!-- /go -->
<!-- rust -->
| Function | Sends | Notes |
| --- | --- | --- |
| `date_picker` | `2026-01-31` | |
| `date_time_picker` | `2026-01-31T12:00:00Z` | Shown in the visitor's time zone, sent in UTC. |
| `time_picker` | `12:00`, or `12:00:30` with seconds | |

`seconds()` lets people choose the seconds of a time. `min` and `max` limit the days or times people can choose, in
the same form as the value. The read closure gives the value as text in the same form, as `to_string()` does for a
`Timestamp`.
<!-- /rust -->

```go fragment
larakit.DateTimePicker("published_at", "Published at").Hint("Your time"),
larakit.DatePicker("starts_on", "Starts on").Min("2026-01-01"),
```

```rust fragment
date_time_picker("published_at", "Published at", |p: &Post| {
    p.published_at.as_ref().map(|t| t.to_string())
})
.hint("Your time"),
date_picker("starts_on", "Starts on", |e: &Event| e.starts_on.to_string()).min("2026-01-01"),
```
