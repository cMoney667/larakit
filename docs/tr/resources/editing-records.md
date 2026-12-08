---
title: Kayıtları düzenleme
description: Bir kaydın formunun nerede açıldığı; iki kişi onu düzenlediğinde ya da oturum sona erdiğinde ne olduğu.
---

# Kayıtları düzenleme

## Formların açıldığı yer

Her formun kendine ait bir adresi vardır. Yazılar ekranı için:

| Adres | Ne gösterir |
| --- | --- |
| `/admin/posts/create` | Yeni bir yazının formu. |
| `/admin/posts/7/edit` | 7 numaralı yazının formu. |
| `/admin/posts/7` | 7 numaralı yazının görünümü; ekranın görünümü yoksa formu. |

New ve Edit butonları bu adreslere gider. Bu sayede tarayıcının Geri butonu formu kapatır, bir adres paylaşılabilir
ya da yeni bir sekmede açılabilir. Formun nerede çizileceği bütün panelin bir ayarıdır:

| Ayar | Form nerede açılır |
| --- | --- |
| `dialog` | Sayfanın ortasında, listenin üzerinde bir dialog içinde. Varsayılan budur. |
| `drawer` | Sayfanın kenarında, listenin üzerinde bir çekmece içinde. |
| `page` | Listenin yerine, kendine ait bir sayfada. |

<!-- go -->
Bunu panelde, `admin/admin.go` içinde `Layout` ile ayarlayın:

```go fragment
Layout: larakit.Layout{Form: "drawer"},
```
<!-- /go -->
<!-- rust -->
Bunu panelde, `src/admin.rs` içinde `.layout` ile ayarlayın:

```rust fragment
.layout(Layout {
    form: "drawer".into(),
    ..Layout::default()
})
```
<!-- /rust -->

Diğer layout ayarları için [temalar ve layout](../styling/themes-and-layout.md#formlar-nerede-alr) sayfasına bakın. Bir
[ilişki yöneticisinin](relation-managers.md) formları, kaydın sayfasına ait oldukları için her zaman bir dialog içinde
açılır.

Biri içinde değişiklik olan bir formu kapatırsa panel, değişiklikleri atmadan önce sorar. Form kendine ait bir
sayfaysa tarayıcı da sekme kapanmadan ya da başka bir site yüklenmeden önce sorar.

Kaydettikten sonra panel listeye döner; arama, sıralama, filtreler ve sayfa olduğu gibi kalır. Ekranın altında
"Saved." ya da "Created." görünür.

## İki kişi aynı kaydı düzenlediğinde

İki kişi aynı kaydı açıp ikisi de Save'e basabilir. Larakit, ikisinin de fark etmeden diğerinin yaptığının üzerine
yazmamasını sağlar.

Form, gösterdiği kaydın sürümünü hatırlar. Kaydedilirken sunucu bu sürümü, satırı kilitleyen bir transaction içinde
veritabanındaki kayıtla karşılaştırır. Arada başka biri kaydettiyse hiçbir şey yazılmaz. Bunun yerine form:

- bu kişinin değiştirmediği her alan için diğer kişinin değerlerini alır,
- bu kişinin değiştirdiği alanlarda onun değerlerini korur,
- ikisinin de değiştirdiği her alanı, diğer kişinin kaydettiği değer ve bir "Use theirs" butonuyla işaretler.

Ardından kaydı başka birinin değiştirdiğini söyler ve kişi formu kontrol edip yeniden Save'e basana kadar hiçbir şey
kaydedilmez. Bu her ekranda çalışır. Bir sürüm sütunu eklemeniz ya da kod yazmanız gerekmez.

## Biri yazarken oturum sona erdiğinde

Bir form açıkken oturum sona erebilir; örneğin süresi dolduğunda ya da biri başka bir sekmede çıkış yaptığında. Form
gönderildiğinde panel emeği çöpe atmaz ve sayfadan ayrılmaz. Kişinin oturumunun kapandığını söyleyen bir mesaj
gösterir ve yazdığı her şeyi korur. Panelin bir giriş sayfası varsa mesajda ona giden ve yeni bir sekmede açılan bir
bağlantı bulunur. Kişi orada giriş yapar, geri döner ve butona yeniden basar. Bkz. [giriş yapmak](../configuration/sign-in.md).

Uzun süre açık kalmış bir formun CSRF token'ı eskimiş olabilir. Panel yenisini alır ve formu kendiliğinden bir kez
daha gönderir; böylece form yine kaydedilir.
