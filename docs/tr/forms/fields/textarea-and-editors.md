---
title: Textarea ve editörler
description: Birkaç satırlık metin, zengin metin, Markdown ve kod.
---

# Textarea ve editörler

## Textarea

Textarea birkaç satırlık metindir.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Rows(n)` | Textarea'nın satır cinsinden yüksekliği. |
| `Autosize()` | Textarea'nın metniyle birlikte büyümesini sağlar. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `rows(n)` | Textarea'nın satır cinsinden yüksekliği. |
| `autosize()` | Textarea'nın metniyle birlikte büyümesini sağlar. |
<!-- /rust -->

```go fragment
larakit.Textarea("body", "Body").Rows(10).Autosize(),
```

```rust fragment
textarea("body", "Body", |p: &Post| p.body.clone()).rows(10).autosize(),
```

## Zengin metin editörü

Zengin metin editörü biçimli metin yazar: kalın, italik, başlıklar, listeler, alıntılar, kod ve bağlantılar. Değeri
HTML'dir.

```go fragment
larakit.RichEditor("body", "Body").Toolbar("bold", "italic", "h2", "bulletList", "link").MinHeight(200),
```

```rust fragment
rich_editor("body", "Body", |p: &Post| p.body.clone())
    .toolbar(["bold", "italic", "h2", "bulletList", "link"])
    .min_height(200),
```

Sunucu HTML'i kurallarınız görmeden önce temizler; böylece kaydettiğiniz şey panelden gelmemiş olsa bile
gösterilmesi güvenlidir. Paragrafları, satır sonlarını, kalın, italik, altı çizili ve üstü çizili metni, başlıkları
(`h2` ile `h4` arası), listeleri, alıntıları, kodu, yatay çizgileri ve `http`, `https`, `mailto`, bir yol ya da bir
çapaya giden bağlantıları korur. Geri kalan her şey silinir: script'ler, stiller, frame'ler, resimler, `on...`
attribute'ları ve diğer bütün attribute'lar.

## Markdown ve kod editörleri

Markdown editörü, biçimlendirme butonlarıyla Markdown metni düzenler. Kod editörü kaynak kodu düzenler ve sözdizimini
renklendirir. İkisi de metin gönderir.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Toolbar(buttons...)` | Zengin metin editöründe hangi butonların olduğu; örneğin `"bold"`, `"h2"` ya da `"link"`. |
| `MinHeight(px)`, `MaxHeight(px)` | Zengin metin ya da Markdown editörünün piksel cinsinden en küçük ve en büyük yüksekliği. |
| `Language(lang)` | Kod editörünün dili; örneğin `"json"`. |
| `Wrap()` | Kod editöründe uzun satırları kaydırır. |
| `Rows(n)` | Kod editörünün satır cinsinden yüksekliği. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `toolbar(buttons)` | Zengin metin editöründe hangi butonların olduğu; örneğin `"bold"`, `"h2"` ya da `"link"`. |
| `min_height(px)`, `max_height(px)` | Zengin metin ya da Markdown editörünün piksel cinsinden en küçük ve en büyük yüksekliği. |
| `language(lang)` | Kod editörünün dili; örneğin `"json"`. |
| `wrap()` | Kod editöründe uzun satırları kaydırır. |
| `rows(n)` | Kod editörünün satır cinsinden yüksekliği. |
<!-- /rust -->

```go fragment
larakit.MarkdownEditor("body", "Body").MinHeight(180).MaxHeight(600),
larakit.CodeEditor("settings", "Settings").Language("json").Wrap().Rows(12),
```

```rust fragment
markdown_editor("body", "Body", |p: &Post| p.body.clone())
    .min_height(180)
    .max_height(600),
code_editor("settings", "Settings", |s: &Site| s.settings.clone())
    .language("json")
    .wrap()
    .rows(12),
```
