---
title: Metin girişi
description: Bir satırlık metin ve onu sayılara, e-postalara, renklere ve şifrelere uyduran seçenekler.
---

# Metin girişi

Metin girişi tek satırlık bir metindir. Seçenekleri onu başka değerlere uydurur ve telefonda doğru klavyeyi açar. Ayrı
bir sayı ya da e-posta alanı yoktur: bunlar bir seçenek verilmiş metin girişleridir.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Email()` | Bir e-posta adresi. |
| `Tel()` | Bir telefon numarası. |
| `URL()` | Bir web adresi. |
| `Search()` | Bir arama metni. |
| `Numeric()` | Metin yerine sayı gönderir. |
| `Integer()` | Tam sayı gönderir. Adımı 1 olan `Numeric`'tir. |
| `Password()` | Yazılanı gizler. Bkz. [parolalar](#parolalar). |
| `Revealable()` | Parolayı gösteren bir buton ekler. `Password` gerektirir. |
| `Color()` | Renk seçiciyi açan bir renk örneğiyle bir renk. Bkz. [renkler](#renkler). |
| `Mask(pattern)` | Yazılana biçim verir: `9` bir rakam, `a` bir harf, `*` ikisinden biri, gerisi metindir. |
| `Copyable()` | Metni kopyalayan bir buton ekler. |
| `Datalist(texts...)` | Yazarken metin önerir. Kullanıcı yine de başka bir şey yazabilir. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `email()` | Bir e-posta adresi. |
| `tel()` | Bir telefon numarası. |
| `url()` | Bir web adresi. |
| `search()` | Bir arama metni. |
| `numeric()` | Metin yerine sayı gönderir. |
| `integer()` | Tam sayı gönderir. Adımı 1 olan `numeric`'tir. |
| `password()` | Yazılanı gizler. Bkz. [parolalar](#parolalar). |
| `revealable()` | Parolayı gösteren bir buton ekler. `password` gerektirir. |
| `color()` | Renk seçiciyi açan bir renk örneğiyle bir renk. Bkz. [renkler](#renkler). |
| `mask(pattern)` | Yazılana biçim verir: `9` bir rakam, `a` bir harf, `*` ikisinden biri, gerisi metindir. |
| `copyable()` | Metni kopyalayan bir buton ekler. |
| `datalist(&[texts])` | Yazarken metin önerir. Kullanıcı yine de başka bir şey yazabilir. |
<!-- /rust -->

Bir müşterinin e-posta adresi ve ülkesi, birkaç ülke önerisiyle:

```go fragment
larakit.TextInput("email", "Email").Email().Required(),
larakit.TextInput("country", "Country").MaxLength(2).Datalist("DE", "NL", "PT"),
```

```rust fragment
text_input("email", "Email", |c: &Customer| c.email.clone()).email().required(),
text_input("country", "Country", |c: &Customer| c.country.clone())
    .max_length(2)
    .datalist(&["DE", "NL", "PT"]),
```

Bu seçenekler yalnızca tarayıcıda yardım eder. E-posta klavyesi bir adresi geçerli yapmaz: onu
kurallarınız <!-- go -->`rule.Email`<!-- /go --><!-- rust -->`#[validate(email)]`<!-- /rust --> ile kontrol eder.

## Renkler

Renk, renk seçeneği verilmiş bir metin girişidir. Bir renk örneği tarayıcının renk seçicisini açar, yanındaki metin
de `#0e7a4d` gibi değeri gösterir; değer elle de yazılabilir. Değer metin olduğu için sütun bir string'dir. Mutlaka
bir renk olması gerekiyorsa kurallarınızla kontrol edin. Tabloda onu bir [renk sütunu](../../tables/columns/overview.md) gösterir.

```go fragment
larakit.TextInput("color", "Color").Color().Default("#0e7a4d"),
```

```rust fragment
text_input("color", "Color", |b: &Brand| b.color.clone())
    .color()
    .default_value("#0e7a4d"),
```

## Parolalar

Sunucu bir parola alanının değerini tarayıcıya asla göndermez. Alan her formda boştur; bu yüzden kodunuz boş bir
parolayı "değişmedi" olarak ele alır, yeni bir parolayı da saklamadan önce hash'ler.

```go fragment
larakit.TextInput("password", "Password").Password().Revealable(),
```

```rust fragment
text_input("password", "Password", |_: &User| "").password().revealable(),
```

Bir parola kopyalanabilir olamaz ve varsayılan değeri olamaz.
<!-- go -->
Larakit onu hiç okumadığı için anahtarının modelin bir sütunu olması gerekmez.
<!-- /go -->
