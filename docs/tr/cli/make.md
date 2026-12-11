---
title: larakit make
description: Başlangıç için bir kaynak, sayfa ya da widget yazın ve giriş yapan birini ekleyin.
---

# larakit make

## make

```bash
npx larakit make resource <Name> [--lang go|rust] [--force] [--dry-run]
npx larakit make page <Name> [--lang go|rust] [--force] [--dry-run]
npx larakit make page <Name> --resource <resource> --type list|create|edit|view [--lang go|rust] [--force] [--dry-run]
npx larakit make widget <Name> [--lang go|rust] [--force] [--dry-run] [--stats]
```

Başlangıç dosyalarını yazar. Ad `Post`, `BlogPost`, `blog-post` ya da `blog post` olabilir; adres ve başlık bundan
türetilir (`blog-post`, "Blog Post").

Bir sayfayı ve bir widget'ı kendi React bileşeniniz çizer; bu yüzden komut iki dosya yazar: sunucunun ve
bileşenin.

<!-- go -->
Bir kaynak `admin/resources/` altında kendine ait bir klasör alır; bu klasör bir pakettir. Klasör ve paket kaynağın
adını taşır: alt çizgileri atılmış snake_case adı. Yani `BlogPost`, `blogpost` paketidir:

```text
admin/
├── admin.go
└── resources/
    └── blogpost/
        ├── resource.go
        └── table.go
```

`resource.go` dosyasında `func Resource() *larakit.Resource[models.BlogPost]` vardır: `-id` ile sıralanmış
`blog-post` ekranı. Tablosunun sütunları `table.go` içindedir: bir `id` ve bir `name` sütunu. Model, uygulamanızın
`models.BlogPost` modelidir.

Bir sayfa ve bir widget tek dosyadır: `admin` paketinde `admin/<snake>.go`, örneğin `admin/blog_post.go`:

| Tür | Sunucu dosyasında ne var | Bileşen |
|---|---|---|
| `page` | `func BlogPost() *larakit.Page`: `/admin/blog-post` adresinde, `Component("pages/BlogPost")` ile, bir mesaj gönderen bir `Load` fonksiyonu ve bir "Say hello" çağrısı olan bir sayfa | `resources/js/larakit/components/pages/BlogPost.tsx` mesajı ve çağrıyı çalıştıran bir butonu gösterir |
| `widget` | `func BlogPost() *larakit.Widget`: `{"value": 0}` gönderen bir `ComponentWidget` | `resources/js/larakit/components/widgets/BlogPost.tsx` değeri gösterir |
| `widget --stats` | `func BlogPost() *larakit.Widget`: Larakit'in çizdiği, değiştirilecek tek sayılı bir istatistik widget'ı | Yok |

`larakit install` ile oluşturulmuş `admin/admin.go` dosyasında komut bir kaynağı paketinin import'uyla birlikte
`blogpost.Resource()` olarak `Screens`, bir sayfayı `Pages`, bir widget'ı da `Dashboard` listesine ekler. `install`
ile oluşturulmamış bir panel dosyası için eklenecek satırları yazdırır.

Paket olamayacak bir ad, yerine kullanılacak bir adla birlikte reddedilir. Bunlar bir Go anahtar kelimesi, Go'nun
önceden tanımladığı bir ad, panelin kodunun kullandığı bir ad (örneğin `models` ya da `pages`) ya da
`admin/admin.go`'nun zaten import ettiği bir pakettir:

```text
Func can't be a Go resource: its package would be named func, a Go keyword. Pick another name, such as larakit make resource FuncItem.
```
<!-- /go -->
<!-- rust -->
Bir kaynak `src/admin/resources/` altında kendine ait bir klasör alır; bu klasör kaynağın snake_case adını taşıyan
bir modüldür, örneğin `blog_post`:

```text
src/
├── admin.rs
└── admin/
    └── resources/
        ├── mod.rs
        └── blog_post/
            ├── mod.rs
            └── table.rs
```

`blog_post/mod.rs` dosyasında `pub fn resource() -> Resource<BlogPost>` vardır: `blog-post` ekranı. Tablosunun
sütunları `table.rs` içindedir: `.sortable(BlogPost::id)` ile sıralanabilen bir `id` sütunu. Model, uygulamanızın
`id` alanı olan `crate::models::BlogPost` modelidir. `src/admin/resources/mod.rs` kaynakları `pub mod blog_post;`
ile listeler ve bütün kaynaklar onu paylaşır.

Bir sayfa ve bir widget tek dosyadır: `src/admin/<snake>.rs`, örneğin `src/admin/blog_post.rs`:

| Tür | Sunucu dosyasında ne var | Bileşen |
|---|---|---|
| `page` | `pub fn page() -> Page`: `/admin/blog-post` adresinde, `.component("pages/BlogPost")` ile, bir mesaj gönderen bir `.load(...)` ve bir "Say hello" çağrısı olan bir sayfa | `resources/js/larakit/components/pages/BlogPost.tsx` mesajı ve çağrıyı çalıştıran bir butonu gösterir |
| `widget` | `pub fn widget() -> Widget`: `{"value": 0}` gönderen bir `component_widget` | `resources/js/larakit/components/widgets/BlogPost.tsx` değeri gösterir |
| `widget --stats` | `pub fn widget() -> Widget`: Larakit'in çizdiği, değiştirilecek tek sayılı bir istatistik widget'ı | Yok |

`larakit install` ile oluşturulmuş `src/admin.rs` dosyasında komut bir kaynağı `mod resources;` ve
`.screen(resources::blog_post::resource())` ile kaydeder. Bir sayfa ya da widget için `mod blog_post;` satırını
ekler; bir sayfayı `.page(blog_post::page())` ile, bir widget'ı da `.dashboard([...])` içinde kaydeder. `install` ile
oluşturulmamış bir panel dosyası için eklenecek satırları yazdırır.

Modül olamayacak bir ad, yerine kullanılacak bir adla birlikte reddedilir. Bunlar bir Rust anahtar kelimesi ya da
kodun kullandığı bir crate'in adıdır, örneğin `std` ya da `larakit`:

```text
Type can't be a Rust resource: its module would be named type, a Rust keyword. Pick another name, such as larakit make resource TypeItem.
```
<!-- /rust -->

Bir kaynağın henüz form dosyası yoktur: formu kaynağa [Formlar](../forms/overview.md)'ın gösterdiği gibi kendiniz ekleyin.

Sayfanın bileşeni her [kendi sayfanızın](../configuration/pages.md) prop'larını alır: sunucunun load fonksiyonunun gönderdiği
`data` ve sayfanın çağrılarından birini çalıştıran `run`. Widget'ın bileşeni `data` ve `reload` alır; bkz.
[Panolar](../widgets/custom.md#kendi-bileeninizin-izdii-bir-widget). `laravel dev` çalışırken Vite ikisini de algılar;
sunucu yeniden başladıktan sonra sayfa menüde, widget da panoda görünür.

`--dry-run` hangi dosyaları yazacağını ve onları nereye kaydedeceğini söyler, hiçbir şey yazmaz. Var olan bir dosya
korunur: `--force` ile yeniden yazdırmadığınız sürece komut durur. Var olan ama henüz kaydedilmemiş bir sunucu dosyası
için komutu yeniden çalıştırmak onu kaydeder ve dosyayı korur.

### Tek dosyada yazılmış bir kaynak

0.6.0'dan önce `make resource` bir kaynağı tek dosyaya yazardı, örneğin
<!-- go -->
`admin/blog_post.go`.
<!-- /go -->
<!-- rust -->
`src/admin/blog_post.rs`.
<!-- /rust -->
Böyle bir kaynak olduğu yerde çalışmaya devam eder. Onun adıyla `make resource` yalnızca kaynağı panele kaydeder ve
klasör yazmaz; `make page --resource` da sayfanın bileşenini o dosyada adlandırır (aşağıya bakın).

### Bir kaynağın kendi sayfası

```bash
npx larakit make page Edit --resource orders --type edit
```

`--resource` ve `--type` ile `make page`, bir kaynağın kendi sayfalarından birini (`list`, `create`, `edit` ya da
`view`) kendi bileşeninizle çizer. Larakit'in sayfasını saran bileşeni,
`resources/js/larakit/components/orders/Edit.tsx` dosyasını, ve sayfayı kaynağın klasörüne yazar:

<!-- go -->
```text
admin/resources/orders/
├── pages/
│   └── edit.go
├── resource.go
└── table.go
```

`pages/edit.go` dosyasında, sayfanın açıldığı zamanı gönderen bir `Load` ile
`func Edit() *larakit.ResourcePage[models.Order]` vardır. Komut kaynağa, `larakit.For[...](...)` çağrısının hemen
ardına, `pages` paketinin import'uyla birlikte `Pages(pages.Edit())` ekler. Sonradan yapılan bir sayfa aynı çağrıya
katılır: `Pages(pages.Edit(), pages.List())`. Dosya ve fonksiyon sayfanın türünün adını taşır; yani
`make page Index --resource orders --type list`, `func List()` ile `pages/list.go` dosyasını yazar.
<!-- /go -->
<!-- rust -->
```text
src/admin/resources/orders/
├── pages/
│   ├── edit.rs
│   └── mod.rs
├── mod.rs
└── table.rs
```

`pages/edit.rs` dosyasında, sayfanın açıldığı zamanı gönderen bir `.load(...)` ile
`pub fn page() -> ResourcePage<Order>` vardır; `pages/mod.rs` de onu `pub mod edit;` ile listeler. Komut kaynağın
`mod.rs` dosyasına `mod pages;` satırını, `Resource::new(...)` çağrısının hemen ardına da
`.pages([pages::edit::page()])` ekler. Sonradan yapılan bir sayfa aynı listeye katılır:
`.pages([pages::edit::page(), pages::list::page()])`. Dosya sayfanın türünün adını taşır; yani
`make page Index --resource orders --type list`, `pages/list.rs` dosyasını yazar.
<!-- /rust -->

Bileşenin neler aldığını ve yükleyicinin ne gönderdiğini
[Kaynaklar](../resources/pages.md#bir-kaynan-sayfalarn-kendiniz-izmek) gösterir.

Bir `view` sayfası görüntülenebilir bir kaynak ister, görüntülenebilir bir kaynak da bir form ya da bir
[bilgi listesi](../infolists/overview.md) ister. `make resource`'un yazdığı kaynakta ikisi de yoktur; bu yüzden
`--type view` için komut neyin ekleneceğini söyler:
<!-- go -->
kaynağı `Viewable()` ile işaretleyin ve ona bir form ya da bilgi listesi verin.
<!-- /go -->
<!-- rust -->
kaynağı `.viewable()` ile işaretleyin ve ona bir form ya da bilgi listesi verin.
<!-- /rust -->

Tek dosyada yazılmış bir kaynak için komut yalnızca bileşeni yazar ve onu o dosyada adlandırır:
<!-- go -->
`admin/orders.go` içinde `larakit.For[...](...)` çağrısının hemen ardından `PageComponent("edit", "orders/Edit")`.
<!-- /go -->
<!-- rust -->
`src/admin/orders.rs` içinde `Resource::new(...)` çağrısının hemen ardından `.page_component("edit", "orders/Edit")`.
<!-- /rust -->

Önce `make resource` çalıştırın: kaynak olmadan komut durur. Kaynağı dosyasında bulamazsa eklenecek satırı yazdırır.
Yeniden çalıştırmak kaynakta sayfanın zaten olduğunu söyler; sayfaya başka bir bileşen vermek için adı değiştiren
`--force` seçeneğini verin. Var olan bir `.tsx` dosyası, `--force` vermediğiniz sürece korunur. `--dry-run` hiçbir
şey yazmaz.

## make user

```bash
npx larakit make user [--name Ada] [--email ada@example.com] [--password ...] [--lang go|rust]
```

Kendi [giriş sayfası](../configuration/sign-in.md) olan bir panele giriş yapacak birini ekler. Siz vermediğiniz sürece adı,
e-postayı ve şifreyi (şifre gizli olarak) sorar. E-posta kullanılmıyor olmalı, şifre de en az 8 karakter olmalıdır.
Şifre, uygulamanızın şifreleri hash'lediği şekilde hash'lenir.

`--password` shell geçmişinizde kalır; bu yüzden onu vermeyin ve sorulduğunda şifreyi yazın ya da
`LARAKIT_USER_PASSWORD` ayarlayın. Komut şifreyi uygulamaya hiçbir zaman argüman olarak değil, bu değişkenle verir.

Uygulamanızda panelin kendi komutunu çalıştırır; bunu kendiniz de çalıştırabilirsiniz:

<!-- go -->
```bash
go run . larakit:user
```
<!-- /go -->
<!-- rust -->
```bash
cargo run -- larakit:user
```
<!-- /rust -->

Yeni kullanıcının id'sini yazdırır. Roller açıksa her şeyi yapabilmesi için bu id'yi süper yöneticilere ekleyin.
E-postayı başka bir hesap kullanıyorsa durur ve o hesabın id'sini yazdırır.
