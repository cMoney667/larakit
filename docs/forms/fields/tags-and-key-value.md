---
title: Tags and key-value pairs
description: A list of words, and a list of keys with their values.
---

# Tags and key-value pairs

## Tags input

A tags input edits a list of short texts. People type a text and press Enter, or the separator, to add it.

<!-- go -->
| Method | What it does |
| --- | --- |
| `Separator(s)` | A character that also adds the text as a tag, such as `","`. |
| `Suggestions(tags...)` | Tags to suggest as people type. |
| `MinItems(n)`, `MaxItems(n)` | The fewest and most tags. |
| `Tone(tone)` | The color of the tags, one of the 12 tones. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `separator(s)` | A character that also adds the text as a tag, such as `","`. |
| `suggestions(tags)` | Tags to suggest as people type. |
| `min_items(n)`, `max_items(n)` | The fewest and most tags. |
| `tone(tone)` | The color of the tags, one of the 12 tones. |
<!-- /rust -->

```go fragment
larakit.TagsInput("keywords", "Keywords").Separator(",").Suggestions("news", "guide").MaxItems(8),
```

```rust fragment
tags_input("keywords", "Keywords", |a: &Article| a.keywords.clone())
    .separator(",")
    .suggestions(["news", "guide"])
    .max_items(8),
```

The value is a list of texts, so the column holds a list, such as a JSON column.

## Key-value pairs

A key-value field edits pairs of a key and a value, both text, such as the options of a post. Its value is an object,
so the column is a JSON column.

<!-- go -->
| Method | What it does |
| --- | --- |
| `KeyLabel(s)`, `ValueLabel(s)` | The headings of the key and value columns. |
| `KeyPlaceholder(s)`, `ValuePlaceholder(s)` | The text in an empty key or value. |
| `AddLabel(s)` | The label of the button that adds a pair. |
| `DisableEditingKeys()`, `DisableEditingValues()` | Stops people from changing the keys or the values. |
| `Reorderable()` | Lets people drag the pairs into another order. |
<!-- /go -->
<!-- rust -->
| Method | What it does |
| --- | --- |
| `key_label(s)`, `value_label(s)` | The headings of the key and value columns. |
| `key_placeholder(s)`, `value_placeholder(s)` | The text in an empty key or value. |
| `add_label(s)` | The label of the button that adds a pair. |
| `disable_editing_keys()`, `disable_editing_values()` | Stops people from changing the keys or the values. |
| `reorderable()` | Lets people drag the pairs into another order. |
<!-- /rust -->

```go fragment
larakit.KeyValue("options", "Options").KeyLabel("Option").ValueLabel("Value").AddLabel("Add option"),
```

```rust fragment
key_value("options", "Options", |p: &Post| serde_json::to_value(&p.options).unwrap_or_default())
    .key_label("Option")
    .value_label("Value")
    .add_label("Add option"),
```
