---
title: Tarihler ve saatler
description: Tarih, saat ya da ikisi için seçiciler.
---

# Tarihler ve saatler

Seçiciler bir takvim ya da saat gösterir ve input'unuzun okuyabilmesi için sabit bir biçimde metin gönderir.

<!-- go -->
| Fonksiyon | Gönderdiği | Notlar |
| --- | --- | --- |
| `DatePicker` | `2026-01-31` | Sütun bir `time.Time`, bir `date.Date` ya da metindir. |
| `DateTimePicker` | `2026-01-31T12:00:00Z` | Ziyaretçinin saat diliminde gösterilir, UTC olarak gönderilir. |
| `TimePicker` | `12:00`, saniyeyle `12:00:30` | |

`Seconds()` bir saatin saniyelerinin de seçilebilmesini sağlar. `Min` ve `Max`, seçilebilecek günleri ya da saatleri
değerle aynı biçimde sınırlar. Larakit bir `time.Time`'ı doğru biçimde kendisi yazar.
<!-- /go -->
<!-- rust -->
| Fonksiyon | Gönderdiği | Notlar |
| --- | --- | --- |
| `date_picker` | `2026-01-31` | |
| `date_time_picker` | `2026-01-31T12:00:00Z` | Ziyaretçinin saat diliminde gösterilir, UTC olarak gönderilir. |
| `time_picker` | `12:00`, saniyeyle `12:00:30` | |

`seconds()` bir saatin saniyelerinin de seçilebilmesini sağlar. `min` ve `max`, seçilebilecek günleri ya da saatleri
değerle aynı biçimde sınırlar. Okuma closure'ı değeri aynı biçimde metin olarak verir; bir `Timestamp` için
`to_string()` bunu yapar.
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
