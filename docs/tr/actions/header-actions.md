---
title: Başlık aksiyonları
description: Tablonun üstünde, tek bir kayda ait olmayan butonlar.
---

# Başlık aksiyonları

Tablonun üstünde, New butonunun yanındaki bir aksiyon hiçbir kayıtla ilgili değildir; örneğin bir içe aktarma ya da
bir rapor.
<!-- go -->
`HeaderAction` böyle bir aksiyon, `HeaderAsk` de formlu bir aksiyon oluşturur. Fonksiyon hiçbir kayıt almaz.
<!-- /go -->
<!-- rust -->
`Action::new` böyle bir aksiyon, `Action::ask` de formlu bir aksiyon oluşturur; ikisi de kayıtsız modelin, yani `()`
üzerinde. Fonksiyon `()` alır.
<!-- /rust -->

İzinleri, bir satırın aksiyonlarında olduğu gibi `{screen}.action.{name}`'dir; bu yüzden adları onlarınkinden farklı
olmalıdır.
