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
Sunucu dosyası `admin` paketinde `admin/<snake>.go` dosyasıdır, örneğin `admin/blog_post.go`:

| Tür | Sunucu dosyasında ne var | Bileşen |
|---|---|---|
| `resource` | `func BlogPost() *larakit.Resource[models.BlogPost]`: `id` ve `name` sütunları olan, `-id` ile sıralanmış bir tablo. Model, uygulamanızın `models.BlogPost` modelidir | Yok |
| `page` | `func BlogPost() *larakit.Page`: `/admin/blog-post` adresinde, `Component("pages/BlogPost")` ile, bir mesaj gönderen bir `Load` fonksiyonu ve bir "Say hello" çağrısı olan bir sayfa | `resources/js/larakit/components/pages/BlogPost.tsx` mesajı ve çağrıyı çalıştıran bir butonu gösterir |
| `widget` | `func BlogPost() *larakit.Widget`: `{"value": 0}` gönderen bir `ComponentWidget` | `resources/js/larakit/components/widgets/BlogPost.tsx` değeri gösterir |
| `widget --stats` | `func BlogPost() *larakit.Widget`: Larakit'in çizdiği, değiştirilecek tek sayılı bir istatistik widget'ı | Yok |

`larakit install` ile oluşturulmuş `admin/admin.go` dosyasında komut bir kaynağı `Screens`, bir sayfayı `Pages`, bir
widget'ı da `Dashboard` listesine ekler. `install` ile oluşturulmamış bir panel dosyası için eklenecek satırı
yazdırır.
<!-- /go -->
<!-- rust -->
Sunucu dosyası `src/admin/<snake>.rs` dosyasıdır, örneğin `src/admin/blog_post.rs`:

| Tür | Sunucu dosyasında ne var | Bileşen |
|---|---|---|
| `resource` | `pub fn resource() -> Resource<BlogPost>`: `.sortable(BlogPost::id)` ile sıralanabilen bir `id` sütunu olan bir tablo. Model, uygulamanızın `id` alanı olan `crate::models::BlogPost` modelidir | Yok |
| `page` | `pub fn page() -> Page`: `/admin/blog-post` adresinde, `.component("pages/BlogPost")` ile, bir mesaj gönderen bir `.load(...)` ve bir "Say hello" çağrısı olan bir sayfa | `resources/js/larakit/components/pages/BlogPost.tsx` mesajı ve çağrıyı çalıştıran bir butonu gösterir |
| `widget` | `pub fn widget() -> Widget`: `{"value": 0}` gönderen bir `component_widget` | `resources/js/larakit/components/widgets/BlogPost.tsx` değeri gösterir |
| `widget --stats` | `pub fn widget() -> Widget`: Larakit'in çizdiği, değiştirilecek tek sayılı bir istatistik widget'ı | Yok |

`larakit install` ile oluşturulmuş `src/admin.rs` dosyasında komut `mod blog_post;` satırını ekler; bir kaynağı
`.screen(blog_post::resource())` ile, bir sayfayı `.page(blog_post::page())` ile, bir widget'ı da `.dashboard([...])`
içinde kaydeder. `install` ile oluşturulmamış bir panel dosyası için eklenecek satırları yazdırır.
<!-- /rust -->

Sayfanın bileşeni her [kendi sayfanızın](../configuration/pages.md) prop'larını alır: sunucunun load fonksiyonunun gönderdiği
`data` ve sayfanın çağrılarından birini çalıştıran `run`. Widget'ın bileşeni `data` ve `reload` alır; bkz.
[Panolar](../widgets/custom.md#kendi-bileeninizin-izdii-bir-widget). `laravel dev` çalışırken Vite ikisini de algılar;
sunucu yeniden başladıktan sonra sayfa menüde, widget da panoda görünür.

`--dry-run` hangi dosyaları yazacağını ve onları nereye kaydedeceğini söyler, hiçbir şey yazmaz. Var olan bir dosya
korunur: `--force` ile yeniden yazdırmadığınız sürece komut durur. Var olan ama henüz kaydedilmemiş bir sunucu dosyası
için komutu yeniden çalıştırmak onu kaydeder ve dosyayı korur.

### Bir kaynağın kendi sayfası

```bash
npx larakit make page Edit --resource orders --type edit
```

`--resource` ve `--type` ile `make page`, bir kaynağın kendi sayfalarından birini (`list`, `create`, `edit` ya da
`view`) kendi bileşeninizle çizer. Yalnızca Larakit'in sayfasını saran
`resources/js/larakit/components/orders/Edit.tsx` dosyasını yazar ve onu kaynağın sunucu dosyasında adıyla verir:
<!-- go -->
`admin/orders.go` içinde `larakit.For[...](...)` çağrısının hemen ardından `PageComponent("edit", "orders/Edit")`.
<!-- /go -->
<!-- rust -->
`src/admin/orders.rs` içinde `Resource::new(...)` çağrısının hemen ardından `.page_component("edit", "orders/Edit")`.
<!-- /rust -->
Bileşenin neler aldığını [Kaynaklar](../resources/pages.md#bir-kaynan-sayfalarn-kendiniz-izmek) gösterir.

Önce `make resource` çalıştırın: kaynağın sunucu dosyası olmadan komut durur. Kaynağı dosyada bulamazsa eklenecek
satırı yazdırır. Yeniden çalıştırmak sayfanın zaten adlandırıldığını söyler; sayfaya başka bir bileşen vermek için
adı değiştiren `--force` seçeneğini verin. Var olan bir `.tsx` dosyası, `--force` vermediğiniz sürece korunur.
`--dry-run` hiçbir şey yazmaz.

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
