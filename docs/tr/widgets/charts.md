---
title: Grafikler
description: Her etiket için bir ya da birkaç değerle çubuklar, çizgiler ve dilimler.
---

# Grafikler

Bir grafik bir nokta listesi alır. Bir nokta bir çubuk, bir çizginin bir noktası ya da bir dilimdir; bir etiketi,
bir değeri ve isterseniz tıklanınca açılan bir adresi vardır. Bu halka grafik bir mağazanın siparişlerini duruma göre
gösterir:

```go
// admin/orders_by_status.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// OrdersByStatus splits the orders by their status. A click on a slice opens those orders.
func OrdersByStatus() *larakit.Widget {
	return larakit.DoughnutChart("orders-by-status", "Orders by status", func(ctx context.Context) ([]larakit.Point, error) {
		var points []larakit.Point
		for _, status := range []string{"pending", "paid", "shipped", "cancelled"} {
			n, err := model.Query[models.Order]().WhereEq("status", status).Count(ctx)
			if err != nil {
				return nil, err
			}
			points = append(points, larakit.Point{Label: status, Value: float64(n), Href: "orders?filter.status=" + status})
		}
		return points, nil
	})
}
```

```rust
// src/admin/orders_by_status.rs
use larakit::{Point, Widget, doughnut_chart};

use crate::models::Order;

/// Splits the orders by their status. A click on a slice opens those orders.
pub fn widget() -> Widget {
    doughnut_chart("orders-by-status", "Orders by status", || async {
        let mut points = Vec::new();
        for status in ["pending", "paid", "shipped", "cancelled"] {
            let n = Order::query().filter(Order::status.eq(status)).count().await?;
            points.push(Point::new(status, n).href(format!("orders?filter.status={status}")));
        }
        Ok(points)
    })
}
```

Halka grafik ortasında toplamı ve bir açıklama (legend) gösterir. Çubuk grafik dışındaki her grafiğin altında, ekran
okuyucular ve kesin sayılar için her etiketi ve değeri listeleyen bir tablo vardır. Bir halka ya da pasta grafikte
sıfırın altında değer olamaz. 4 dilimden sonra en küçükler birlikte "Other" olarak gösterilir; tablo yine her birini
listeler. Sonlu bir sayı olmayan bir değer (NaN ya da sonsuz) widget'ı başarısız kılar. Noktası olmayan bir grafik ya
da değerlerinin toplamı 0 olan bir halka grafik, kendi yerinde "No data" gösterir.

## Her etiket için birden fazla değer

Bir seri grafiği her etiket için, her biri kendi renginde ve bir açıklamayla, en fazla 4 değer gösterir: her gün
taslak ve yayınlanmış yazılar ya da bu yılın satışları geçen yılınkilerin yanında. Fonksiyon etiketleri ve serileri
döndürür; her serinin her etiket için, aynı sırada, bir değeri vardır.

Bu sütun grafiği [tarih filtresinin](filters.md#tarih-filtresi) her gününde yazılan taslak ve yayınlanmış yazıları gösterir:

```go
// admin/posts_per_day.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// PostsPerDay shows the drafts and the published posts written on each day the dashboard shows.
func PostsPerDay() *larakit.Widget {
	return larakit.ColumnSeries("posts-per-day", "Posts per day", func(ctx context.Context) ([]string, []larakit.Series, error) {
		days := larakit.Dates(ctx).Days()
		labels := make([]string, len(days))
		drafts := larakit.Series{Label: "Drafts", Values: make([]float64, len(days))}
		published := larakit.Series{Label: "Published", Values: make([]float64, len(days))}
		for i, day := range days {
			labels[i] = day.Format("Jan 2")
			next := day.AddDate(0, 0, 1)
			onDay := func(status string) (float64, error) {
				n, err := model.Query[models.Post]().WhereEq("status", status).
					Where("created_at", ">=", day).Where("created_at", "<", next).Count(ctx)
				return float64(n), err
			}
			var err error
			if drafts.Values[i], err = onDay("draft"); err != nil {
				return nil, nil, err
			}
			if published.Values[i], err = onDay("published"); err != nil {
				return nil, nil, err
			}
		}
		return labels, []larakit.Series{drafts, published}, nil
	}).Wide()
}
```

```rust
// src/admin/posts_per_day.rs
use larakit::{Series, Widget, column_series, dates};
use laravel::time::civil::Date;
use laravel::time::tz::TimeZone;
use laravel::time::{Timestamp, ToSpan};

use crate::models::Post;

/// Shows the drafts and the published posts written on each day the dashboard shows.
pub fn widget() -> Widget {
    column_series("posts-per-day", "Posts per day", || async {
        let (mut labels, mut drafts, mut published) = (Vec::new(), Vec::new(), Vec::new());
        for day in dates().days() {
            let (from, until) = (midnight(day), midnight(day + 1.day()));
            let on = |status: &'static str| {
                Post::query()
                    .filter(Post::status.eq(status))
                    .filter(Post::created_at.ge(from))
                    .filter(Post::created_at.lt(until))
            };
            labels.push(day.strftime("%b %-d").to_string());
            drafts.push(on("draft").count().await?);
            published.push(on("published").count().await?);
        }
        Ok((
            labels,
            vec![Series::new("Drafts", drafts), Series::new("Published", published)],
        ))
    })
    .wide()
}

/// The start of a day, in UTC as the dashboard's days are.
fn midnight(day: Date) -> Timestamp {
    day.to_zoned_datetime(TimeZone::UTC)
        .expect("UTC has every midnight")
        .timestamp()
}
```

<!-- go -->
Bir `Series` kendi `Color` değerini (bir ton) de seçebilir; çizgiler ve alanlar için de `Fill` ile altındaki alanı
doldurabilir, `Smooth` ile eğrisini yumuşatabilir. Aynı `Stack` adına sahip seriler üst üste çizilir.
<!-- /go -->
<!-- rust -->
Widget üzerinde `.stacked(true)` serileri üst üste çizer.
<!-- /rust -->
4'ten fazla seri ya da etiket sayısından farklı sayıda değeri olan bir seri widget'ı başarısız kılar.
