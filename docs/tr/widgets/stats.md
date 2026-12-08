---
title: İstatistikler
description: Panoda bir sıra sayı.
---

# İstatistikler

Bir istatistik widget'ı bir sıra sayı gösterir. Bu widget yazıları ve taslakları sayar ve çalışan Larakit sürümünü
gösterir:

```go
// admin/overview.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Overview counts the posts and the drafts, and shows the running Larakit.
func Overview() *larakit.Widget {
	return larakit.Stats("overview", "Overview", func(ctx context.Context) ([]larakit.Stat, error) {
		posts, err := model.Query[models.Post]().Count(ctx)
		if err != nil {
			return nil, err
		}
		drafts, err := model.Query[models.Post]().WhereEq("status", "draft").Count(ctx)
		if err != nil {
			return nil, err
		}
		return []larakit.Stat{
			{Label: "Posts", Value: posts, Icon: "file", Href: "posts"},
			{Label: "Drafts", Value: drafts, Icon: "edit", Href: "posts?filter.status=draft", Color: "warning", Note: "waiting to be published"},
			{Label: "Larakit", Value: larakit.Version(), Icon: "package"},
		}, nil
	}).Wide()
}
```

```rust
// src/admin/overview.rs
use larakit::{Stat, Widget, stats};

use crate::models::Post;

/// Counts the posts and the drafts, and shows the running Larakit.
pub fn widget() -> Widget {
    stats("overview", "Overview", || async {
        let posts = Post::query().count().await?;
        let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
        Ok(vec![
            Stat::new("Posts", posts).icon("file").href("posts"),
            Stat::new("Drafts", drafts)
                .icon("edit")
                .href("posts?filter.status=draft")
                .color("warning")
                .note("waiting to be published"),
            Stat::new("Larakit", larakit::version()).icon("package"),
        ])
    })
    .wide()
}
```

Taslakların notu sarı görünür; sayılarına tıklamak yazılar ekranını taslak filtresi açık olarak açar. Bir sayı
ziyaretçinin dilinde biçimlendirilir ve büyükse kısaltılır (12.3K); tam sayı fareyle üzerine gelince görünür.

<!-- go -->
| `Stat` alanı | Ne yapar |
|---|---|
| `Label` | Sayının üstündeki metin |
| `Value` | Bir sayı ya da `larakit.Version()` gibi bir metin |
| `Icon` | Etiketin yanında bir ikon, örneğin `file` ya da `users` |
| `Note` | Değerin altında küçük bir metin |
| `Color` | Notu ve trend çizgisini renklendirir: `gray`, `primary`, `info`, `success`, `warning` ya da `danger` |
| `Chart` | Sayının altında küçük bir trend çizgisi, en eski değer önce |
| `Screen` | Sayının bağlandığı ekran, adıyla |
| `Href` | Sayının bunun yerine bağlandığı yer, örneğin `posts?filter.status=draft`; bkz. [Bağlantılar](overview.md#tablolara-balantlar) |
<!-- /go -->
<!-- rust -->
| `Stat` metodu | Ne yapar |
|---|---|
| `Stat::new(label, value)` | Sayının üstündeki metin ve sayı ya da `larakit::version()` gibi bir metin |
| `.icon(name)` | Etiketin yanında bir ikon, örneğin `file` ya da `users` |
| `.note(text)` | Değerin altında küçük bir metin |
| `.color(tone)` | Notu ve trend çizgisini renklendirir: `gray`, `primary`, `info`, `success`, `warning` ya da `danger` |
| `.chart(values)` | Sayının altında küçük bir trend çizgisi, en eski değer önce |
| `.screen(name)` | Sayının bağlandığı ekran, adıyla |
| `.href(address)` | Sayının bunun yerine bağlandığı yer, örneğin `posts?filter.status=draft`; bkz. [Bağlantılar](overview.md#tablolara-balantlar) |
<!-- /rust -->

Başka bir renk ya da sonlu bir sayı olmayan bir trend değeri, istatistiği adıyla söyleyen bir mesajla widget'ı
başarısız kılar. Önceki döneme göre değişim için bir alan yoktur: onu [tarih filtresiyle](filters.md#tarih-filtresi) hesaplayıp
nota yazın, oradaki örneğin yaptığı gibi.
