---
title: Kendi sayfalarınız
description: Gövdesini React bileşeninizin çizdiği, verisi ve çağrıları sunucu kodunuzdan gelen bir sayfa ve bir plugin'in sayfası.
---

# Kendi sayfalarınız

## Kendi sayfanız

Sayfanın ihtiyacı widget'lar, butonlar ve bir form değilse, sayfanın gövdesini uygulamanızın bir React bileşeni
çizer. Sunucu kodunuz bileşenin adını verir, gösterdiği verileri yükler ve çalıştırabileceği çağrıları listeler.
Çevresindeki her şeyi yine Larakit çizer.

İki dosyayı da komut satırı yazar:

```bash
npx larakit make page Packing
```

<!-- go -->
Komut `admin/packing.go` ve `resources/js/larakit/components/pages/Packing.tsx` dosyalarını yazar ve `Packing()`'i
`admin/admin.go` içindeki `Pages` listesine ekler. Sonra onları doldurun. İşte gönderilmeyi bekleyen ödenmiş
siparişleri, her birinde bir Ship butonuyla listeleyen bir sayfa; paneliyle birlikte tek dosyada:
<!-- /go -->
<!-- rust -->
Komut `src/admin/packing.rs` ve `resources/js/larakit/components/pages/Packing.tsx` dosyalarını yazar, `src/admin.rs`
dosyasına da `mod packing;` ve `.page(packing::page())` satırlarını ekler. Sonra onları doldurun. İşte gönderilmeyi
bekleyen ödenmiş siparişleri, her birinde bir Ship butonuyla listeleyen bir sayfa; paneliyle birlikte tek dosyada:
<!-- /rust -->

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Shop",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Pages:  []*larakit.Page{Packing()},
	}
}

// Ship is what the component sends with run("ship", { number }).
type Ship struct {
	Number string `json:"number"`
}

func (s *Ship) Rules() validation.Rules {
	return validation.For(s, rule.Field(&s.Number, rule.Required))
}

// Packing is drawn by resources/js/larakit/components/pages/Packing.tsx.
func Packing() *larakit.Page {
	return larakit.NewPage("packing", "Packing").
		Icon("package").
		Description("Paid orders that wait to be shipped.").
		Component("pages/Packing").
		Load(func(ctx context.Context) (map[string]any, error) {
			orders, err := model.Query[models.Order]().
				WhereEq("status", "paid").
				Oldest("placed_at").
				Limit(20).
				Get(ctx)
			if err != nil {
				return nil, err
			}
			list := make([]map[string]any, 0, len(orders))
			for _, o := range orders {
				list = append(list, map[string]any{"number": o.Number, "total": o.Total})
			}
			return map[string]any{"orders": list}, nil
		}).
		Calls(larakit.Call("ship", "Ship", func(ctx context.Context, in Ship) (string, error) {
			// Mark the order as shipped where you keep your orders.
			return "Order " + in.Number + " is shipped.", nil
		}))
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel};
use serde_json::json;

use crate::models::Order;

pub fn panel() -> Panel {
    Panel::new("Shop", "/admin", |request| larakit::user_id(request).is_some()).page(packing())
}

/// What the component sends with run("ship", { number }).
#[laravel::input]
#[validate(anyone)]
pub struct Ship {
    #[validate(required)]
    pub number: String,
}

/// Drawn by resources/js/larakit/components/pages/Packing.tsx.
pub fn packing() -> Page {
    Page::new("packing", "Packing")
        .icon("package")
        .description("Paid orders that wait to be shipped.")
        .component("pages/Packing")
        .load(|| async {
            let orders = Order::query()
                .filter(Order::status.eq("paid"))
                .order_by(Order::placed_at.asc())
                .limit(20)
                .get()
                .await?;
            let list: Vec<_> = orders
                .into_iter()
                .map(|o| json!({ "number": o.number, "total": o.total }))
                .collect();
            Ok(json!({ "orders": list }))
        })
        .calls([Action::call("ship", "Ship", |input: Ship| async move {
            // Mark the order as shipped where you keep your orders.
            Ok(format!("Order {} is shipped.", input.number))
        })])
}
```

Bileşen, yükleme fonksiyonunun cevabını `data` olarak, sunucuda bir çağrıyı çalıştıran `run`'ı da birlikte alır:

```tsx
// resources/js/larakit/components/pages/Packing.tsx
import { useState } from 'react';
import type { PageProps } from '@larakit/react';

/** What the server's load function answers. */
type Data = { orders: { number: string; total: number }[] };

/** The packing list. Larakit draws the menu and the heading, this draws the rest. */
export default function Packing({ data, run }: PageProps<Data>) {
    const [busy, setBusy] = useState<string | null>(null);
    const ship = async (number: string) => {
        setBusy(number);
        await run('ship', { number });
        setBusy(null);
    };
    if (data.orders.length === 0) {
        return <p className="muted">Nothing to ship.</p>;
    }
    return (
        <ul className="surface divide-y rounded-(--lk-radius) border">
            {data.orders.map((order) => (
                <li key={order.number} className="flex items-center justify-between p-4">
                    <span>
                        {order.number} <span className="muted">{(order.total / 100).toFixed(2)}</span>
                    </span>
                    <button type="button" className="btn" disabled={busy === order.number} onClick={() => ship(order.number)}>
                        Ship
                    </button>
                </li>
            ))}
        </ul>
    );
}
```

`/admin/packing` adresini ya da menüdeki "Packing" öğesini açın. Sayfada "Packing" başlığı, "Paid orders that wait to
be shipped." satırı ve altında sizin listeniz vardır. Ship'e tıklamak siparişin numarasını sunucuya gönderir; "Order
… is shipped." mesajı görünür ve liste yeniden yüklenir.

Ad, yani `pages/Packing`, dosyanın `resources/js/larakit/components` içindeki `.tsx`'siz yoludur. Dosya yoksa sayfa
onu adıyla anan kırmızı bir kutu gösterir, `npx larakit doctor` da bunu söyler. `laravel dev` çalışırken bileşeni
değiştirdikçe Vite sayfayı günceller.

### Larakit'in çizdikleri

Menüyü, breadcrumb'ı, başlığı, metin satırını ve başlığın yanındaki butonları
(<!-- go -->`.Actions(...)`<!-- /go --><!-- rust -->`.actions([...])`<!-- /rust -->), her sayfada olduğu gibi
Larakit çizer. Sayfayı kimin açabileceğini denetler, sayfa yüklenirken bir yer tutucu, hata olursa bir mesaj
gösterir. Veriler sayfayla birlikte gelir; böylece panel sunucuda render edildiğinde bileşeniniz de sunucuda çizilir.
Başlığın altındaki her şeyi bileşeniniz çizer. Bileşeni olan bir sayfanın widget'ları ya da formu olmaz: onları
bileşenin içinde çizin.

### Veriler ve çağrılar

<!-- go -->
`Load` sayfa her açıldığında çalışır ve bir map döndürür; bileşen bunu `data` olarak alır. `Calls`, bileşenin
çalıştırabileceği ama başlığın yanında buton olmayan şeyleri listeler. `larakit.Call(name, label, run)` bir çağrı
yapar: `run`, bileşenin gönderdiğini input'un tipine çözülmüş ve input'un kurallarıyla denetlenmiş olarak alır ve
ziyaretçiye gösterilecek mesajla cevap verir. Bileşenden bir şey beklemeyen bir çağrı herhangi bir `HeaderAction`
olabilir.
<!-- /go -->
<!-- rust -->
`.load(...)` sayfa her açıldığında çalışır ve bir JSON nesnesi döndürür; bileşen bunu `data` olarak alır.
`.load_with_request(...)` aynısıdır, isteği de alır; örneğin etkin tenant'ı okumak için. `.calls([...])`, bileşenin
çalıştırabileceği ama başlığın yanında buton olmayan şeyleri listeler. `Action::call(name, label, run)` bir çağrı
yapar: `run`, bileşenin gönderdiğini input'a çözülmüş ve kurallarıyla denetlenmiş olarak alır ve ziyaretçiye
gösterilecek mesajla cevap verir. `Action::call_with_request` isteği de alır. Bileşenden bir şey beklemeyen bir çağrı
herhangi bir `Action::new(name, label, |_: ()| async { ... })` olabilir.
<!-- /rust -->

Bileşen sayfanın butonlarını da aynı şekilde çalıştırabilir: butonlar ve çağrılar tek bir ad listesini paylaşır, bu
yüzden bir buton ile bir çağrı aynı adı taşıyamaz. Her çağrının, bir buton gibi `page.{page}.action.{name}` izni
vardır, burada `page.packing.action.ship`; sayfanın kendi kuralı da ona uygulanır. Biri bir rolü önizlerken çağrı
çalışmaz.

### Bileşenin prop'ları

Bileşenin aldıklarının tipini `@larakit/react`'teki `PageProps<T>` verir; `T` verinin biçimidir:

| Prop | Ne olduğu |
|---|---|
| `data` | Yükleme fonksiyonunun cevabı |
| `run(name, payload?)` | Sayfanın bir çağrısını ya da butonunu, aldığı şey olarak `payload` ile çalıştırır. Mesajı ya da kırmızı hatayı gösterir, ardından `data`'yı yeniden yükler |
| `reload()` | `data`'yı yeniden yükler |
| `href(path?)` | Sayfanın adresi |
| `path` | Panelin bir sayfasında boştur |

`run` asla hata fırlatmaz. Çağrı çalıştığında `{ ok: true, message }`, çalışmadığında
`{ ok: false, status, message, errors }` döndürür: ziyaretçi çalıştıramıyorsa `status` 403'tür, payload input'un
kurallarına uymuyorsa 422'dir ve alanlara göre mesajlar `errors` içindedir. `run` önce bir şey sormaz; bir çağrı onay
gerektiriyorsa bileşeninizde sorun.

### Uygulama başlarken denetlenenler

Panel sayfayı uygulama başlarken denetler ve bir şey yanlışsa bir mesajla durur:

- Bileşenin adı `resources/js/larakit/components` içinde bir yoldur, örneğin `pages/Packing`. `../Packing` gibi
  klasörden çıkan bir ad reddedilir.
- Bileşeni olan bir sayfanın widget'ları ya da formu olamaz.
- Bileşeni olmayan bir sayfa veri yükleyemez ve çağrılara sahip olamaz.
- Bir buton ile bir çağrı aynı adı paylaşamaz.
- Bir [kaydın sayfasının](../resources/pages.md#bir-kaydn-sayfalar) bileşeni olamaz.

## Bir plugin'in sayfası

Bir [plugin](../plugins/using.md), plugin'in bileşenlerinin çizdiği kendi sayfalarını getirebilir. Bunlar menüde panelin
sayfalarından sonra gelir; panelin yolu, plugin'in id'si ve sayfanın adından oluşan adreste durur, örneğin
`/admin/reports/posts`, ve `page.reports/posts` gibi `page.{plugin}/{page}` iznine sahiptir. Plugin'in bileşeni
[kendi sayfanızın](#bileenin-proplar) aldığı prop'ların aynısını alır. Bir plugin'in nasıl sayfa eklediğini [Plugin'ler](../plugins/server-part.md#sayfalar) sayfası anlatır.
