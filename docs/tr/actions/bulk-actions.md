---
title: Toplu aksiyonlar
description: İnsanların tabloda işaretlediği kayıtlar için aksiyonlar.
---

# Toplu aksiyonlar

Toplu aksiyon, tablonun checkbox'larıyla seçilen kayıtlarda çalışır. Kullanıcı sayfadaki kayıtları ya da arama ve
filtrelerin bulduğu bütün kayıtları seçebilir. Yukarıdaki yazılar ekranında toplu bir Publish var.

<!-- go -->
`action.NewBulk` bir toplu aksiyon oluşturur; fonksiyonu seçilen kayıtları bir liste olarak alır. Bir satır
aksiyonunda olduğu gibi `Confirm`, `Danger`, `Icon`, `Color`, `Variant`, `Size`, `IconOnly`, `Authorize` ve sorusunun
seçenekleri vardır. Formu, `InMenu`'su ve `Outside`'ı yoktur.
<!-- /go -->
<!-- rust -->
`Bulk::new` bir toplu aksiyon oluşturur; fonksiyonu seçilen kayıtları bir liste olarak alır. Bir satır aksiyonunda
olduğu gibi `confirm`, `danger`, `icon`, `color`, `variant`, `size`, `icon_only`, `authorize` ve sorusunun seçenekleri
vardır. Formu, `in_menu`'su ve `outside`'ı yoktur.
<!-- /rust -->

Çalıştığında olanlar:

- Authorize fonksiyonu her kayıt için karar verir. Aksiyonun fonksiyonu yalnızca çalışabileceği kayıtları alır.
  Diğerleri atlanır ve panel kaç tane olduğunu söyler.
- Ziyaretçinin göremeyeceği kayıtlar, hiç yokmuş gibi dışarıda bırakılır.
- Her şey kayıtlar kilitli olarak tek bir veritabanı transaction'ı içinde olur; yani ya hepsi için olur ya da hiçbiri
  için.
- Kullanıcı tek tek en fazla 500 kayıt ya da filtrelerin bulduğu bütün kayıtları, en fazla 5000 tane, seçebilir.
  Daha fazlası için önce filtreler.

Toplu aksiyonun izni `{screen}.bulk.{name}`'dir. Ekranda aynı adda bir satır aksiyonu varsa, [aksiyonlu ekrandaki](overview.md#aksiyonlu-bir-ekran) Publish'te
olduğu gibi, ikisi satır aksiyonunun iznini (`{screen}.action.{name}`) paylaşır.
