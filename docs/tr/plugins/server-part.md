---
title: Sunucu tarafı
description: Bir plugin'in sunucu kodunun widget'larını, sayfalarını, görünümlerini ve route'larını nasıl getirdiği.
---

# Sunucu tarafı

Sunucu tarafı `larakit.json`'ı okur ve widget'ları, sayfaları, görünümleri ve route'ları getirir. Stars'ınki,
görünümü olmadan, şöyledir; dosyanın tamamı <!-- go -->[`plugins/stars/stars.go`](../../plugins/stars/stars.go):<!-- /go --><!-- rust -->[`plugins/stars/src/lib.rs`](../../plugins/stars/src/lib.rs):<!-- /rust -->

```go fragment
//go:embed larakit.json
var manifest []byte

// Plugin, puanları yıldız olarak gösterir. average, widget'ın ve sayfanın gösterdiği değerdir.
func Plugin(average func(ctx context.Context) (float64, error)) *larakit.Plugin {
	data := func(ctx context.Context) (map[string]any, error) {
		n, err := average(ctx)
		return map[string]any{"average": n, "max": 5}, err
	}
	return &larakit.Plugin{
		Manifest: manifest,
		Dashboard: []*larakit.Widget{
			larakit.CustomWidget("stars/average", "stars-average", "Average rating", data),
		},
		Pages: []*larakit.Page{larakit.NewPage("ratings", "Ratings").Load(data).Icon("star")},
		Routes: func(route *routing.Router, prefix string) {
			route.Get(prefix+"/about", func(*web.Request) *web.Response { return web.JSON(map[string]string{"name": "Stars"}) })
			route.Post(prefix+"/thanks", func(*web.Request) *web.Response { return web.JSON(map[string]string{"message": "Thank you"}) })
		},
	}
}
```

```rust fragment
/// Puanları yıldız olarak gösterir. `average`, widget'ın ve sayfanın gösterdiği değerdir.
pub fn plugin<F>(average: impl Fn() -> F + Send + Sync + 'static) -> Plugin
where
    F: Future<Output = laravel::Result<f64>> + Send + 'static,
{
    let average = Arc::new(average);
    let data = move || {
        let average = average();
        async move { Ok(json!({ "average": average.await?, "max": 5 })) }
    };
    Plugin::new(include_str!("../larakit.json"))
        .widget(custom_widget("stars/average", "stars-average", "Average rating", data.clone()))
        .page(Page::new("ratings", "Ratings").load(data).icon("star"))
        .routes(|route, prefix| {
            route.get(&format!("{prefix}/about"), || async {
                Json(json!({ "name": "Stars" }))
            });
            route.post(&format!("{prefix}/thanks"), || async {
                Json(json!({ "message": "Thank you" }))
            });
        })
}
```

<!-- go -->
`//go:embed`, kodun yanındaki `larakit.json`'ı okur; böylece manifest tek bir yerde durur. `Plugin` bir struct'tır:
ayarladığınız alanları adlarıyla yazın.

| Alan | Ne tutar |
|---|---|
| `Manifest` | `larakit.json`'ın metni |
| `Screens` | Panelinkilerden sonra gelen ekranlar |
| `Dashboard` | Panelinkilerden sonra gelen widget'lar |
| `Pages` | Menüde ekranlardan sonra gelen sayfalar |
| `Presets` | `id/name` olarak seçilen görünümler |
| `Routes` | Plugin'in `prefix` altındaki kendi istekleri |
| `Boot` | Uygulama için başka her şey; örneğin migration'lar ya da job'lar |

`Check()`, panelin kendi kontrollerini plugin üzerinde, her görünümüyle birlikte çalıştırır: onu bir testte çağırın.
<!-- /go -->
<!-- rust -->
`include_str!`, `larakit.json`'ı crate'ten okur; böylece manifest tek bir yerde durur. `Plugin::new` onu alır, gerisi
metotlardır:

| Metot | Ne ekler |
|---|---|
| `.screen(resource)` | Panelinkilerden sonra gelen bir ekran |
| `.widget(widget)` | Panelinkilerden sonra gelen bir widget |
| `.page(page)` | Menüde ekranlardan sonra gelen bir sayfa |
| `.preset(name, preset)` | `id/name` olarak seçilen bir görünüm |
| `.routes(\|route, prefix\| ...)` | Plugin'in `prefix` altındaki kendi istekleri |
| `.boot(\|app\| ...)` | Uygulama için başka her şey; örneğin migration'lar ya da job'lar |

`.check()`, panelin kendi kontrollerini plugin üzerinde, her görünümüyle birlikte çalıştırır: onu bir testte çağırın.
<!-- /rust -->

## Sayfalar

Bir plugin'in sayfasının `larakit.json`'daki `pages`'ten gelen bir adı, bir etiketi ve yanıtını tarayıcı
bileşeninin `data` olarak aldığı bir yükleme fonksiyonu vardır. `{panel}/{plugin}/{page}` adresinde durur, örneğin
`/admin/stars/ratings`; sunucu tarafında render açıksa onu sunucu da çizer.

Sayfanın adresinden sonra gelen kısım bileşenin `path`'idir: `/admin/stars/ratings/about` adresinde, hâlâ encode
edilmiş haliyle, `about`'tur. `href('about')` böyle bir bağlantı oluşturur, `href()` sayfanın kendisine bağlanır,
`reload()` da `data`'yı yeniden yükler.

Sayfa ayrıca menü için bir ikon, bir grup başlığı ve kimin açabileceğinin kontrolünü alır. İzni
`page.{plugin}/{page}`'dir, örneğin `page.stars/ratings`; bkz. [İzinler](../users/permissions.md).

<!-- go -->
```go fragment
larakit.NewPage("ratings", "Ratings").Load(data).
	Icon("star").
	Group("Content").
	Allow(func(ctx context.Context) bool { return auth.ID(ctx) == "1" })
```
<!-- /go -->
<!-- rust -->
```rust fragment
Page::new("ratings", "Ratings")
    .load(data)
    .icon("star")
    .group("Content")
    .allow(|request| larakit::user_id(request) == Some("1"))
```
<!-- /rust -->

Bir plugin'in sayfasını yalnızca kendi `ui`'ı çizer: panelin kendi sayfalarının widget'ları, formları ve bileşenleri
ona göre değildir. Tek bir uygulamanın sayfası için bkz. [Sayfalar](../configuration/pages.md).

## Görünümler

Bir görünümün, bir [temada](../styling/themes-and-layout.md#tokenlar) olduğu gibi, iki mod için ve yalnızca açık ya da
yalnızca karanlık mod için token'ları vardır. Stars `night`'ı getirir:

<!-- go -->
```go fragment
Presets: map[string]larakit.Preset{
	"night": {
		Tokens: map[string]string{"primary": "#7c3aed", "radius": "1rem"},
		Dark:   map[string]string{"primary": "#a78bfa", "on-primary": "#1e1b4b", "bg": "#0b0a1a", "surface": "#17152b"},
	},
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.preset(
    "night",
    Preset {
        tokens: tokens(&[("primary", "#7c3aed"), ("radius", "1rem")]),
        dark: tokens(&[("primary", "#a78bfa"), ("on-primary", "#1e1b4b"), ("bg", "#0b0a1a")]),
        ..Preset::default()
    },
)
```

Oradaki `tokens`, çiftlerden bir `Tokens` map'i oluşturan, plugin'e ait küçük bir fonksiyondur.
<!-- /rust -->

Bir panel onu plugin'in id'si ve adıyla seçer:

<!-- go -->
```go fragment
Theme: larakit.Theme{Preset: "stars/night"},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.theme(Theme { preset: "stars/night".into(), ..Theme::default() })
```
<!-- /rust -->

## Route'lar

Plugin'in kendi istekleri `{panel}/api/plugins/{id}` olan `prefix`'in altında durur; örneğin
`/admin/api/plugins/stars`. Onlara yalnızca panelin içeri aldığı kişiler ulaşabilir ve bir şeyi değiştiren bir istek,
panelin her isteği gibi CSRF token'ı gerektirir. `pluginApi` onu gönderir.

Biri paneli bir rol olarak önizlerken route'lar yalnızca `GET`'e yanıt verir. Panelin hiçbir izni bir route'u
kapsamaz; bu yüzden izne ihtiyacı olan bir route onu kendisi kontrol eder:

<!-- go -->
```go fragment
Routes: func(route *routing.Router, prefix string) {
	route.Post(prefix+"/thanks", func(r *web.Request) *web.Response {
		if auth.ID(r) != "1" {
			return web.Abort(403)
		}
		return web.JSON(map[string]string{"message": "Thank you"})
	})
},
```
<!-- /go -->
<!-- rust -->
```rust fragment
.routes(|route, prefix| {
    route.post(&format!("{prefix}/thanks"), |request: Request| async move {
        if larakit::user_id(&request) != Some("1") {
            return Err(laravel::abort(403));
        }
        Ok(Json(json!({ "message": "Thank you" })))
    });
})
```
<!-- /rust -->
