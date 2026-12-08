---
title: Bir kaynağın kendi sayfaları
description: Bir kaynağın liste, form ya da görüntüleme sayfasını kendi React bileşeninizle çizin ve her kayda kendi sayfalarını verin.
---

# Bir kaynağın kendi sayfaları

Bir kaynağın sayfalarını uygulamanızın bir bileşeni çizebilir, her kaydın da kendi sayfaları olabilir.

## Bir kaynağın sayfalarını kendiniz çizmek

Bir kaynağın kendine ait dört sayfası vardır: liste, kayıt oluşturan form, bir kaydı düzenleyen form ve görüntüleme
sayfası. Bunlardan herhangi birini uygulamanızın bir React bileşeni çizebilir. Bileşen Larakit'in sayfasını sarar ve
çevresine ihtiyacınız olanı ekler; örneğin bir siparişin formunun üstüne bir özet ya da onu gönderen bir buton.

Bileşeni komut satırı yazar ve kaynağa adını verir:

```bash
npx larakit make page Edit --resource orders --type edit
```

<!-- go -->
Komut `resources/js/larakit/components/orders/Edit.tsx` dosyasını yazar ve `admin/orders.go` içindeki kaynağa,
`larakit.For[...](...)` çağrısının hemen ardına `PageComponent("edit", "orders/Edit")` ekler:

```go fragment
larakit.For[models.Order]("orders", "Orders").
	PageComponent("edit", "orders/Edit").
	Form(fill, larakit.TextInput("number", "Number"), larakit.TextInput("status", "Status"))
```

Sayfalar `list`, `create`, `edit` ve `view`'dur; `larakit.ResourcePages` bunları listeler.
<!-- /go -->
<!-- rust -->
Komut `resources/js/larakit/components/orders/Edit.tsx` dosyasını yazar ve `src/admin/orders.rs` içindeki kaynağa,
`Resource::new(...)` çağrısının hemen ardına `.page_component("edit", "orders/Edit")` ekler:

```rust fragment
Resource::new("orders", "Orders", Order::query)
    .page_component("edit", "orders/Edit")
    .form(fields, create, update)
```

Sayfalar `list`, `create`, `edit` ve `view`'dur; `larakit::RESOURCE_PAGES` bunları listeler.
<!-- /rust -->

Bileşen Larakit'in kendi sayfasını `Default` olarak alır ve istediği yere çizer:

```tsx
// resources/js/larakit/components/orders/Edit.tsx
import type { ResourcePageProps } from '@larakit/react';

/** An order's edit page: a line above Larakit's form, and a Ship button below it. */
export default function Edit({ id, Default, run }: ResourcePageProps) {
    return (
        <div className="space-y-4">
            <p className="muted text-sm">Order {id}</p>
            <Default />
            <button type="button" className="btn" onClick={() => run('ship', id)}>
                Ship
            </button>
        </div>
    );
}
```

Bir siparişin düzenleme sayfasını, `/admin/orders/7/edit` adresini açın. Önce "Order 7", sonra başlığı ve Save
butonuyla Larakit'in formu, en altta da kaynağın `ship` aksiyonunu 7 numaralı siparişte çalıştıran Ship butonu
görünür. Form her zamanki gibi kaydeder, hatalarını gösterir ve kaynağın kurallarına uyar: adresler Larakit'indir,
yalnızca çizim sizindir. Düzenleme ya da görüntüleme sayfasındaki `Default`, kaydın
[ilişki yöneticilerini](relation-managers.md) de içerir.

Bileşeninizin çizdiği bir oluşturma, düzenleme ya da görüntüleme sayfası, panelin formları bir dialog ya da drawer
içinde açılsa bile her zaman kendi başına bir sayfadır. Listenin butonları yine kaydın adresine, örneğin
`/admin/orders/7/edit`'e gider ve o adres bileşeninizi bir sayfa olarak çizer. Sizin çizmediğiniz sayfalar dialog ya
da drawer olarak açılmaya devam eder.

### Bileşenin prop'ları

Bileşenin aldıklarının tipini `@larakit/react`'teki `ResourcePageProps` verir:

| Prop | Ne olduğu |
|---|---|
| `Default` | Larakit'in kendi sayfası: tablosu, araması ve filtreleriyle liste, ya da başlığıyla kaydın formu veya görüntüsü |
| `page` | Bunun hangi sayfa olduğu: `list`, `create`, `edit` ya da `view` |
| `id` | Düzenleme ve görüntüleme sayfalarında kaydın id'si, diğerlerinde `null` |
| `record` | Düzenleme ve görüntüleme sayfalarında kayıt; değerleri ve ziyaretçinin onunla neler yapabileceğiyle |
| `screen` | Kaynağın tanımı: sütunları, alanları, aksiyonları ve geri kalanı |
| `table`, `query` | Listenin satırları ve toplamları; araması, sıralaması, filtreleri ve sayfası |
| `errors` | Başarısız bir kaydetmeden sonraki alan hataları |
| `run(action, id?)` | Kaynağın aksiyonlarından birini çalıştırır: `id` verilirse bir kaydın aksiyonunu, verilmezse bir başlık aksiyonunu. Aksiyonda varsa onay sorar ve formunu gösterir, mesajı gösterir ve sayfayı yeniden yükler |
| `reload()` | Sayfanın prop'larını yeniden yükler |
| `href(to?)` | Kaynağın bir adresi: `href()` liste, `href('/7/edit')` bir kaydın formu |
| `path` | Panelin bulunduğu yer, örneğin `/admin` |

### Larakit'in yapı taşları

Sayfayı `Default`'u sarmak yerine kendi düzeninizle kurmak için `@larakit/react`, Larakit'in onu çizdiği parçaları
dışa aktarır: `ResourceTable` liste, `RecordForm` bir kaydın formu ya da görüntüsü, `InfolistView` de bir
[bilgi listesidir](../infolists/overview.md). `PageHeader`, `Breadcrumb`, `Table`, `Filters`, `Form`, `Section` ve `ActionButton`
de oradadır. Böyle bir sayfada ilişkili kayıtların tablosu `ResourceTable` ile çizilebilir.

```tsx
// resources/js/larakit/components/orders/View.tsx
import { InfolistView, PageHeader, RecordForm, type ResourcePageProps } from '@larakit/react';

/** Bir siparişin görüntüleme sayfası: solda bilgi listesi, sağda salt okunur formu. */
export default function View({ id, screen, record, href }: ResourcePageProps) {
    if (id === null) return null;
    return (
        <div className="space-y-4">
            <PageHeader title={`Order ${id}`} />
            <div className="grid gap-4 lg:grid-cols-2">
                {screen.infolist && <InfolistView resource={screen} infolist={screen.infolist} data={record?.values ?? {}} />}
                <RecordForm resource={screen} layout="page" id={id} view close={() => { location.href = href(); }} />
            </div>
        </div>
    );
}
```

Sayfanın kendi `screen`'ini alırlar. `ResourceTable`, `resource={screen}` ile birlikte `form` olarak bir kaydın
nasıl açılacağını alır: `dialog` (varsayılan), `drawer` ya da `page`.

### Uygulama başlarken denetlenenler

Panel adları uygulama başlarken denetler ve bir şey yanlışsa bir mesajla durur:

- Sayfa `list`, `create`, `edit` ve `view`'dan biridir.
- Bileşenin bir adı vardır ve bu ad `resources/js/larakit/components` içinde bir yoldur, örneğin `orders/Edit`.
<!-- go -->
- `view` sayfası için bir bileşen, görüntülenebilir bir kaynak ister: onu `Viewable` ile işaretleyin.
<!-- /go -->
<!-- rust -->
- `view` sayfası için bir bileşen, görüntülenebilir bir kaynak ister: onu `viewable` ile işaretleyin.
<!-- /rust -->

Bileşenin dosyası yoksa sayfa onu adıyla anan kırmızı bir kutu gösterir, `npx larakit doctor` da hangi kaynağın hangi
sayfasını çizdiğini söyler.

## Bir kaydın sayfaları

Bir ekran her kayda, panelin bir sayfasıyla aynı şekilde kurulan kendi sayfalarını verebilir: bir başlık, bir satır
metin, butonlar ve widget'lar. Burada her yazının bir "History" sayfası var:

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:    "Blog",
		Path:    "/admin",
		Access:  func(r *web.Request) bool { return auth.Check(r) },
		Screens: []larakit.Screen{Posts()},
	}
}

func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(larakit.Text("title", "Title")).
		RecordPages(History())
}

// History, her yazının bir sayfasıdır.
func History() *larakit.Page {
	return larakit.NewPage("history", "History").
		Icon("clock").
		Widgets(larakit.Stats("about", "About", func(ctx context.Context) ([]larakit.Stat, error) {
			p := larakit.Record[models.Post](ctx)
			return []larakit.Stat{
				{Label: "Status", Value: p.Status},
				{Label: "Created", Value: p.CreatedAt.Format("2 Jan 2006")},
			}, nil
		})).
		Actions(larakit.HeaderAction("remind", "Remind the author", func(ctx context.Context) (string, error) {
			p := larakit.Record[models.Post](ctx)
			return "Reminded the author of " + p.Title + ".", nil
		}))
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel, Resource, Stat, stats, text};

use crate::models::Post;

pub fn panel() -> Panel {
    Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some()).screen(posts())
}

pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .columns([text("title", "Title", |p: &Post| p.title.clone())])
        .record_pages([history()])
}

/// Her yazının bir sayfası.
pub fn history() -> Page {
    Page::new("history", "History")
        .icon("clock")
        .widgets([stats("about", "About", || async {
            let post = larakit::record::<Post>()?;
            Ok(vec![
                Stat::new("Status", post.status),
                Stat::new("Created", post.created_at.strftime("%-d %b %Y").to_string()),
            ])
        })])
        .actions([Action::new("remind", "Remind the author", |_: ()| async {
            let post = larakit::record::<Post>()?;
            Ok(format!("Reminded the author of {}.", post.title))
        })])
}
```

Yazılar tablosunun her satırının ⋮ menüsünde "History" bulunur. 7 numaralı yazı için `/admin/posts/7/history`
adresini açar; yazının durumunu, tarihini ve bir "Remind the author" butonunu gösterir.

Widget'lar ve butonlar kaydı <!-- go -->`larakit.Record`<!-- /go --><!-- rust -->`larakit::record`<!-- /rust --> ile
okur. Kayıt, adresin işaret ettiği kayıttır ve ekranın okuduğu gibi okunur; bu yüzden kaydı göremeyen bir ziyaretçi
404 alır.
<!-- go -->
Bir kaydın sayfası dışında `Record` nil'dir. Bu, bir butondaki `Authorize` denetimini de kapsar; panel butonları
listelerken bu denetim kayıt olmadan çalışır.
<!-- /go -->
<!-- rust -->
Bir kaydın sayfası dışında `record` bir 404'tür. Bu, bir butondaki `authorize` denetimini de kapsar; panel butonları
listelerken bu denetim kayıt olmadan çalışır.
<!-- /rust -->

Bir kaydın sayfasının formu olmaz ve adı `edit` ya da `new` olamaz. Ziyaretçinin ekranı görebilmesi ve
`{screen}.page.{name}` iznine, burada `posts.page.history`'ye, sahip olması gerekir. Her butonun da bir izni vardır:
`posts.page.history.action.remind`.
