---
title: Bilgi listeleri
description: Bir kayıt için biçimlendirilmiş girdiler, bölümler ve listelerle düzenlenmiş salt okunur bir sayfa.
---

# Bilgi listeleri

Bilgi listesi (infolist) tek bir kaydı salt okunur gösterir ve düzenlemek için değil okumak için yerleştirilir:
yazının başlığı bir başlık olarak, durumu bir badge olarak, gövdesi biçimlendirilmiş metin olarak, yorumları bir
liste olarak. Bilgi listesi yoksa [görüntülenebilir](../resources/viewing-records.md) bir kaynak, her alanı kilitli
olarak formunu gösterir. Kayıt formundan daha iyi okunuyorsa ya da kaynağın hiç formu yoksa bir bilgi listesi ekleyin.

## Eksiksiz bir örnek

Bu yazılar ekranının formu yok. Bir yazıya tıklamak onu iki sütunda, salt okunur açar: solda yazı, sağda
ayrıntıları, altta da yorumları.

```go
// admin/posts.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Posts, blogun yazılarını listeler. Bir yazıya tıklamak onu salt okunur gösterir.
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Query(func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
			return q.With("comments")
		}).
		Columns(
			larakit.Text("title", "Title").Searchable(),
			larakit.Badge("status", "Status"),
		).
		Infolist(
			larakit.Section("Post",
				larakit.TextEntry("title", "Title"),
				larakit.ImageEntry("cover", "Cover").Size(160),
				larakit.MarkdownEntry("body", "Body").SpanFull(),
			).Span(2),
			larakit.Section("Details",
				larakit.BadgeEntry("status", "Status").
					Colors(map[string]string{"draft": "warning", "published": "success"}),
				larakit.TextEntry("user.name", "Author").Icon("user"),
				larakit.TextEntry("category.name", "Category").Placeholder("None"),
				larakit.TextEntry("published_at", "Published").DateTime().Placeholder("Not yet"),
				larakit.TextEntry("views", "Views").Number(0),
				larakit.BoolEntry("featured", "Featured"),
			).Aside(),
			larakit.Section("Comments",
				larakit.RepeatableEntry("comments", "Comments",
					larakit.TextEntry("body", "Comment"),
					larakit.BoolEntry("approved", "Approved"),
				).Columns(2).SpanFull(),
			).SpanFull().Collapsible(),
		).
		InfolistColumns(3)
}
```

```rust
// src/admin/posts.rs
use larakit::{
    Resource, badge, badge_entry, bool_entry, image_entry, markdown_entry, nothing,
    repeatable_entry, section, text, text_entry,
};

use crate::models::Post;

/// Blogun yazıları. Bir yazıya tıklamak onu salt okunur gösterir.
pub fn resource() -> Resource<Post> {
    Resource::new("posts", "Posts", || {
        Post::query()
            .with(Post::user)
            .with(Post::category)
            .with(Post::comments)
    })
    .icon("file")
    .columns([
        text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title),
        badge("status", "Status", |p: &Post| p.status.clone()),
    ])
    .infolist([
        section(
            "Post",
            [
                text_entry("title", "Title", |p: &Post| p.title.clone()),
                image_entry("cover", "Cover", |p: &Post| p.cover.clone()).size(160),
                markdown_entry("body", "Body", |p: &Post| p.body.clone()).span_full(),
            ],
        )
        .span(2),
        section(
            "Details",
            [
                badge_entry("status", "Status", |p: &Post| p.status.clone())
                    .colors([("draft", "warning"), ("published", "success")]),
                text_entry("user.name", "Author", |p: &Post| p.user.name.clone()).icon("user"),
                text_entry("category.name", "Category", |p: &Post| {
                    p.category.as_ref().map(|c| c.name.clone())
                })
                .placeholder("None"),
                text_entry("published_at", "Published", |p: &Post| {
                    p.published_at.map(|t| t.to_string())
                })
                .date_time()
                .placeholder("Not yet"),
                text_entry("views", "Views", |p: &Post| p.views).number(0),
                bool_entry("featured", "Featured", |p: &Post| p.featured),
            ],
        )
        .aside(),
        section(
            "Comments",
            [repeatable_entry(
                "comments",
                "Comments",
                [
                    text_entry("body", "Comment", nothing),
                    bool_entry("approved", "Approved", nothing),
                ],
                |p: &Post| serde_json::to_value(&*p.comments).unwrap_or_default(),
            )
            .columns(2)
            .span_full()],
        )
        .span_full()
        .collapsible(),
    ])
    .infolist_columns(3)
}
```

Bilgi listesi kaynağı kendiliğinden görüntülenebilir yapar; böylece her satır bir View butonu alır ve bir satıra
tıklamak `/admin/posts/7` adresini açar. Kayıt, formların açıldığı yerde açılır: bir dialog içinde, bir drawer içinde
ya da kendi sayfasında (bkz. [Temalar ve layout](../styling/themes-and-layout.md#formlar-nerede-alr)). Orada yazının
başlığı, kapağı ve gövdesi genişliğin üçte ikisini doldurur; yanlarındaki daha dar bir kart da durumunu, yazarını,
kategorisini, tarihini, görüntülenme sayısını ve öne çıkıp çıkmadığını listeler. Altta katlanabilen bir kart her
yorumu bir tik ya da çarpıyla listeler. Kaynağın bir formu da varsa yazıyı değiştirebilenler bir Edit butonu görür.

## Anahtarlar ve değerler

Her girdinin (entry) bir anahtarı ve bir etiketi vardır. Etiket değerin üstünde gösterilir.

<!-- go -->
Anahtar, [sütunlarda](../tables/columns/overview.md#anahtarlar-ve-deerler) olduğu gibi modelin bir sütunudur: `published_at`,
`PublishedAt` alanıdır; `user.name` ise yazının `User` ilişkisini izler ve Larakit bu ilişkiyi kendiliğinden yükler.
Yorumların listesi gibi, bir anahtarın noktayla anmadığı bir ilişkiyi kaynağın
[sorgusu](../resources/listing-records.md#ekrann-eritii-kaytlar) `With` ile yükler.
<!-- /go -->
<!-- rust -->
Anahtar, bilgi listesinde benzersiz olan, sizin seçtiğiniz bir addır; etiketten sonraki fonksiyon da değeri okur.
Kaynağın sorgusu, fonksiyonların okuduğu ilişkileri yükler; yukarıda `.with(Post::comments)` bunu yapar.
<!-- /rust -->

<!-- go -->
## Birden çok kaynak için bir bilgi listesi

`NewInfolist`, `WithInfolist` ile birden fazla kaynağa verebileceğiniz bir bilgi listesi oluşturur:

```go fragment
var postDetails = larakit.NewInfolist(
	larakit.TextEntry("title", "Title"),
	larakit.TextEntry("user.name", "Author"),
).Columns(2)

larakit.For[models.Post]("posts", "Posts").WithInfolist(postDetails)
```
<!-- /go -->

## Panel başlarken yapılan denetimler

Panel, başlarken bilgi listesini bir kez denetler ve bir şey yanlışsa bir mesajla durur: aynı anahtara sahip iki
girdi, metin ya da badge olmayan bir girdide bir biçim, bunlara sahip olmayan bir girdide bir boyut, renkler,
etiketler, bir ton, madde işaretleri ya da doğru ve yanlış ikonları, var olmayan bir renk, 12'den fazla sütun, girdisi
olmayan ya da bir listenin içindeki bir liste, ya da hiçbir girdiyi anmayan bir koşul (bir listede, listenin hiçbir
girdisini).
<!-- go -->
Modelde olmayan bir anahtar da reddedilir.
<!-- /go -->

## Bir bilgi listesindeki her şey

<!-- go -->
| Kaynaktaki metot | Ne yapar |
| --- | --- |
| `Infolist(items...)` | Bilgi listesini belirler ve kaynağı görüntülenebilir yapar. |
| `InfolistColumns(n)` | Bilgi listesinin 1 ile 12 arasında kaç sütunu olduğu. |
| `WithInfolist(spec)` | `NewInfolist` ile yapılmış bir bilgi listesini belirler. |
<!-- /go -->
<!-- rust -->
| Kaynaktaki metot | Ne yapar |
| --- | --- |
| `infolist(items)` | Bilgi listesini belirler ve kaynağı görüntülenebilir yapar. |
| `infolist_columns(n)` | Bilgi listesinin 1 ile 12 arasında kaç sütunu olduğu. |
<!-- /rust -->
