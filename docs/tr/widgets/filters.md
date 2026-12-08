---
title: Filtreler
description: Tek bir widget'ın filtreleri ve tüm panonun tarih filtresi.
---

# Filtreler

Bir widget'ın kendi filtreleri olabilir; panonun üstündeki tarih filtresi de her widget'ı değiştirir.

## Widget filtreleri

Bir widget'ın kendine ait filtreleri olabilir: üst köşesinde yalnızca o widget'ı değiştiren select'ler. Fonksiyon
seçilen değeri okur; hiçbir şey seçilmemişse filtrenin varsayılanını alır.

```go
// admin/order_count.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// OrderCount counts the orders of the status that its filter chooses.
func OrderCount() *larakit.Widget {
	return larakit.Stats("order-count", "Orders", func(ctx context.Context) ([]larakit.Stat, error) {
		q := model.Query[models.Order]()
		if status := larakit.WidgetFilter(ctx, "status"); status != "" {
			q = q.WhereEq("status", status)
		}
		n, err := q.Count(ctx)
		return []larakit.Stat{{Label: "Orders", Value: n, Icon: "cart"}}, err
	}).
		Filters(larakit.FilterSpec{
			Name: "status", Label: "Status", Default: "paid",
			Options: []larakit.Choice{
				{Value: "pending", Label: "Pending"},
				{Value: "paid", Label: "Paid"},
				{Value: "shipped", Label: "Shipped"},
			},
		}).
		Empty("No orders of this status").
		Assistive("The number of orders of the chosen status")
}
```

```rust
// src/admin/order_count.rs
use larakit::{Choice, Stat, Widget, select_filter, stats_with_request};

use crate::models::Order;

/// Counts the orders of the status that its filter chooses.
pub fn widget() -> Widget {
    stats_with_request("order-count", "Orders", |request| {
        let status = larakit::widget_filter(request, "status");
        async move {
            let mut q = Order::query();
            if let Some(status) = status {
                q = q.filter(Order::status.eq(status));
            }
            let n = q.count().await?;
            Ok(vec![Stat::new("Orders", n).icon("cart")])
        }
    })
    .filters([select_filter(
        "status",
        "Status",
        Order::status,
        [
            Choice::new("pending", "Pending"),
            Choice::new("paid", "Paid"),
            Choice::new("shipped", "Shipped"),
        ],
    )])
    .empty("No orders of this status")
    .assistive("The number of orders of the chosen status")
}
```

Widget'ın köşesine bir Status select'i gelir. "Shipped" seçmek widget'ı gönderilmiş siparişlerle yeniden yükler;
diğer widget'lar olduğu gibi kalır. <!-- go -->`DeferFilters()`<!-- /go --><!-- rust -->`.defer_filters(true)`<!-- /rust --> ile
widget, ziyaretçi Apply'a tıklayana kadar bekler.

<!-- go -->
`WidgetFilter` tarayıcının gönderdiği değeri ya da filtrenin `Default` değerini okur. Bir karşılaştırmadan fazlası için
kullanmadan önce onu her girdi gibi kontrol edin.
<!-- /go -->
<!-- rust -->
`larakit::widget_filter` tarayıcının gönderdiği değeri ya da `None` okur. Bir karşılaştırmadan fazlası için
kullanmadan önce onu her girdi gibi kontrol edin.
<!-- /rust -->

## Tarih filtresi

Panonun üstündeki bir tarih filtresi, ziyaretçinin her widget'ın göstereceği günleri seçmesini sağlar. Panel onu
açar ve son kaç günle başlayacağını söyler:

```go
// admin/admin.go
package admin

import (
	"context"
	"fmt"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Panel is the admin panel at /admin. Its dashboard starts with the last 30 days.
func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:      "Admin",
		Path:      "/admin",
		Access:    func(r *web.Request) bool { return auth.Check(r) },
		Auth:      larakit.Auth[models.User](),
		Dates:     30,
		Dashboard: []*larakit.Widget{NewPosts()},
	}
}

// NewPosts counts the posts of the chosen days, and compares them with as many days before.
func NewPosts() *larakit.Widget {
	return larakit.Stats("new-posts", "New posts", func(ctx context.Context) ([]larakit.Stat, error) {
		d := larakit.Dates(ctx)
		now, err := postsIn(d).Count(ctx)
		if err != nil {
			return nil, err
		}
		before, err := postsIn(d.Previous()).Count(ctx)
		if err != nil {
			return nil, err
		}
		color := "success"
		if now < before {
			color = "danger"
		}
		note := fmt.Sprintf("%+d on the %d days before", now-before, len(d.Days()))
		return []larakit.Stat{{Label: "New posts", Value: now, Icon: "file", Note: note, Color: color}}, nil
	})
}

// postsIn finds the posts created in a range of days.
func postsIn(d larakit.DateRange) *model.Builder[models.Post] {
	return model.Query[models.Post]().Where("created_at", ">=", d.From).Where("created_at", "<", d.Until)
}
```

```rust
// src/admin.rs
use larakit::{DateRange, Panel, Stat, Widget, dates, stats};
use laravel::db::Builder;

use crate::models::{Post, User};

/// The admin panel at /admin. Its dashboard starts with the last 30 days.
pub fn panel() -> Panel {
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .auth(larakit::auth::<User>())
        .dates(30)
        .dashboard([new_posts()])
}

/// Counts the posts of the chosen days, and compares them with as many days before.
fn new_posts() -> Widget {
    stats("new-posts", "New posts", || async {
        let d = dates();
        let now = posts_in(d).count().await?;
        let before = posts_in(d.previous()).count().await?;
        let change = now as i64 - before as i64;
        Ok(vec![
            Stat::new("New posts", now)
                .icon("file")
                .note(format!("{change:+} on the {} days before", d.days().len()))
                .color(if now < before { "danger" } else { "success" }),
        ])
    })
}

/// The posts created in a range of days.
fn posts_in(d: DateRange) -> Builder<Post> {
    Post::query()
        .filter(Post::created_at.ge(d.from()))
        .filter(Post::created_at.lt(d.until()))
}
```

Panonun başlığına "Last 30 days" olarak ayarlı bir tarih filtresi gelir. Daha kısa aralıklar, bu ay, bu yıl ve iki
tarih seçilen "Custom" seçeneğini de sunar. Widget o günlerin yeni yazılarını, sayının altında yeşil renkte "+4 on
the 30 days before" ile gösterir. Ziyaretçi başka günler seçtiğinde her widget onlar için yeniden yüklenir. Seçim
tarayıcı sekmesi için tutulur; ziyaretçi panoya döndüğünde hâlâ oradadır.

Gün sayısı 1 ile 366 arasındadır; varsayılan olan 0, tarih filtresi yok demektir. Tarihleri kullanıp kullanmayacağına
her widget kendisi karar verir.
<!-- go -->
Onları `larakit.Dates(ctx)` ile okur; bu, tarih filtresi olmayan bir panoda son 7 günü verir.

| `DateRange` alanı ya da metodu | Ne olduğu |
|---|---|
| `From` | İlk günün başlangıcı |
| `Until` | Son günden sonraki günün başlangıcı; bu yüzden `<` ile karşılaştırın |
| `Days()` | Her gün, en eski önce, gece yarısında |
| `Previous()` | Karşılaştırmak için bundan hemen önceki aynı uzunluktaki aralık |
<!-- /go -->
<!-- rust -->
Onları `larakit::dates()` ile okur; bu, tarih filtresi olmayan bir panoda son 7 günü verir.

| `DateRange` metodu | Ne olduğu |
|---|---|
| `.from()` | İlk günün başlangıcı |
| `.until()` | Son günden sonraki günün başlangıcı; bu yüzden `lt` ile karşılaştırın |
| `.days()` | Her gün, en eski önce, bir `Vec<Date>` olarak |
| `.previous()` | Karşılaştırmak için bundan hemen önceki aynı uzunluktaki aralık |

`dates()` widget'ın kendi task'ında çalışır. Widget'ın spawn ettiği bir task son 7 günü alır; bu yüzden önce
aralığı okuyun ve onu aktarın.
<!-- /rust -->

Günler UTC gece yarısında başlar; ilk ve son gün ikisi de sayılır. Tarayıcı her widget'a
`?from=2026-01-01&to=2026-01-31` ile sorar. Yanlış bir tarih, sondan sonra gelen bir ilk gün ya da 10 yıldan uzun
bir aralık, fonksiyonunuz çalışmadan önce 422 döner.
