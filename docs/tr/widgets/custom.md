---
title: Kendi widget'ınız
description: Gövdesini React bileşeninizin çizdiği bir widget, plugin'lerden gelen widget'lar ve panonun tamamını kendiniz çizmek.
---

# Kendi widget'ınız

Uygulamanızın bir bileşeni bir widget'ı ya da panonun tamamını çizebilir.

## Kendi bileşeninizin çizdiği bir widget

Türlerden hiçbiri uymadığında istediğiniz veriyi gönderin ve onu uygulamanızın bir React bileşeniyle çizin. İki
dosyayı da komut satırı sizin için yazar:

```bash
npx larakit make widget Revenue
```

<!-- go -->
`admin/revenue.go` ve `resources/js/larakit/components/widgets/Revenue.tsx` dosyalarını yazar ve `Revenue()`
çağrısını `admin/admin.go` içindeki `Dashboard` listesine ekler. Sonra bunları doldurun. Burada sunucu ödenmiş
siparişleri toplar:
<!-- /go -->
<!-- rust -->
`src/admin/revenue.rs` ve `resources/js/larakit/components/widgets/Revenue.tsx` dosyalarını yazar ve
`src/admin.rs` içine `mod revenue;` ile `.dashboard([...])` içine `revenue::widget()` ekler. Sonra bunları doldurun.
Burada sunucu ödenmiş siparişleri toplar:
<!-- /rust -->

```go
// admin/revenue.go
package admin

import (
	"context"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Revenue is drawn by resources/js/larakit/components/widgets/Revenue.tsx, with what its function answers as data.
func Revenue() *larakit.Widget {
	return larakit.ComponentWidget("revenue", "Revenue", "widgets/Revenue", func(ctx context.Context) (map[string]any, error) {
		orders, err := model.Query[models.Order]().WhereEq("status", "paid").Count(ctx)
		if err != nil {
			return nil, err
		}
		cents, err := model.Query[models.Order]().WhereEq("status", "paid").Sum[int64](ctx, "total")
		return map[string]any{"cents": cents, "orders": orders}, err
	}).Poll(time.Minute)
}
```

```rust
// src/admin/revenue.rs
use larakit::{Widget, component_widget};
use serde_json::json;

use crate::models::Order;

/// Drawn by resources/js/larakit/components/widgets/Revenue.tsx, with what its function answers as data.
pub fn widget() -> Widget {
    component_widget("revenue", "Revenue", "widgets/Revenue", || async {
        let paid = || Order::query().filter(Order::status.eq("paid"));
        let orders = paid().count().await?;
        let cents: i64 = paid().sum(Order::total).await?.unwrap_or(0);
        Ok(json!({ "cents": cents, "orders": orders }))
    })
    .poll(60)
}
```

bileşen de bu cevabı `data` olarak alır:

```tsx
// resources/js/larakit/components/widgets/Revenue.tsx
import type { ComponentWidgetProps } from '@larakit/react';

/** What the server's function answers. */
type Data = { cents: number; orders: number };

/** The revenue of the paid orders. Larakit draws the card and its title, this draws what is in it. */
export default function Revenue({ data }: ComponentWidgetProps<Data>) {
    const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'EUR' });
    return (
        <div>
            <p className="text-3xl font-semibold tabular-nums">{money.format(data.cents / 100)}</p>
            <p className="muted mt-1 text-sm">from {data.orders} paid orders</p>
        </div>
    );
}
```

Widget diğerleri gibi, "Revenue" başlıklı, içinde tutarın olduğu bir karttır. Kartı, başlığı, bileşeninizin
etrafındaki bağlantıları ve filtreleri, yüklenirken gösterilen yer tutucuyu ve başarısız olduğunda çıkan mesajı
Larakit çizer; poll ayarının söylediği gibi her dakika yeniden sorar. Widget, genişliği, bağlantıları, filtreleri ve
kimin gördüğü gibi [bir widget'ın her seçeneğini](overview.md#her-widgetn-seenekleri) alır ve panoda olduğu gibi bir
[sayfada](../configuration/pages.md#widgetlar) da çalışır.

`@larakit/react` paketindeki `ComponentWidgetProps<T>`, `T` verinin şekli olmak üzere bileşenin aldıklarının
tiplerini verir: `data`, fonksiyonun seçilen tarihler ve filtreler için verdiği cevap; `reload()` ise sunucuya
yeniden sorar. Bir widget'ın `run` fonksiyonu yoktur: veri gösterir; bir şeyi değiştiren butonların yeri bir
sayfadır. Bütün bir sayfayı bileşeninizle çizmek için bkz. [Kendi sayfanız](../configuration/custom-pages.md#kendi-sayfanz).

Ad, yani `widgets/Revenue`, dosyanın `resources/js/larakit/components` içindeki `.tsx` uzantısız yoludur; dosya
eksikse bunu `npx larakit doctor` söyler. `laravel dev` çalışırken siz bileşeni değiştirdikçe Vite kartı günceller.

<!-- go -->
Böyle bir widget yapmanın tek yolu `ComponentWidget` fonksiyonudur: `CustomWidget("component", ...)` uygulama
başlarken reddedilir, çünkü `CustomWidget` plugin'lerin widget'ları içindir.
<!-- /go -->
<!-- rust -->
Böyle bir widget yapmanın tek yolu `component_widget` fonksiyonudur: `custom_widget("component", ...)` uygulama
başlarken reddedilir, çünkü `custom_widget` plugin'lerin widget'ları içindir.
<!-- /rust -->

### Plugin'lerden gelen widget'lar

Bir plugin kendine ait bir widget türü getirebilir, örneğin Stars plugin'inin ortalama puanı. Widget plugin'in
bileşenini, `stars/average`, adıyla verir ve ona veri gönderir:

```go fragment
larakit.CustomWidget("stars/average", "rating", "Average rating", func(ctx context.Context) (map[string]any, error) {
	return map[string]any{"average": 4.2, "max": 5}, nil
}),
```

```rust fragment
custom_widget("stars/average", "rating", "Average rating", || async {
    Ok(json!({ "average": 4.2, "max": 5 }))
}),
```

Bkz. [Plugin'ler](../plugins/using.md).

## Panoyu kendiniz çizin

Panoyu üç [layout parçası](../styling/layout-parts.md) çizer ve kendi bileşenleriniz bunlardan herhangi birini devralabilir:

| Parça | Ne çizer | Props tipi | Ne alır |
|---|---|---|---|
| `dashboard` | Widget'ların grid'i | `DashboardProps` | `widgets`, `Widget` |
| `widget` | Gösterdiğinin etrafında tek bir widget | `WidgetProps` | `widget`, `children` |
| `stat` | Bir istatistik widget'ının tek bir sayısı | `StatProps` | `stat`, `href?` |

Her biri ayrıca Larakit'in kendi çizimi olan `Default` değerini alır. Bu `stat` bileşeni rengi `danger` olan her
sayının etrafına kırmızı bir çerçeve koyar, diğerlerini olduğu gibi bırakır:

```tsx
// resources/js/larakit/components/parts/Stat.tsx
import type { StatProps } from '@larakit/react';

/** A number of a stats widget: a red frame when it is bad news. */
export default function Stat(props: StatProps) {
    if (props.stat.color !== 'danger') return <props.Default {...props} />;
    return (
        <div className="rounded-(--lk-radius) p-2 ring-2 ring-red-500">
            <props.Default {...props} />
        </div>
    );
}
```

`npx larakit ui publish stat` dosyayı yazar ve parçayı paneldeki bu dosyaya verir:

```go fragment
Parts: map[string]string{"stat": "parts/Stat"},
```

```rust fragment
.part("stat", "parts/Stat")
```

Parçaları kim çizerse çizsin, tarih filtresi ve panonun başlığı Larakit'in kalır.
