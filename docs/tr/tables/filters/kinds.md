---
title: Filtre türleri
description: Select'ler, başka bir modelin kayıtları, tarihler, evet/hayır, toggle'lar ve kendi filtreleriniz.
---

# Filtre türleri

<!-- go -->
| Filtre | Tuttuğu kayıtlar |
| --- | --- |
| `SelectFilter[T](name, label, choices...)` | Sütunu seçilen bir değere sahip olanlar. |
| `SelectFilterFrom[T, R](name, label, column, query)` | Başka bir modelin seçilen kaydına (örneğin bir yazara) ait olanlar. |
| `DateFilter[T](name, label)` | Sütunu iki gün arasında olanlar. |
| `YesNoFilter[T](name, label)` | Doğru-yanlış sütunu doğru ya da yanlış olanlar. |
| `EmptyFilter[T](name, label)` | Sütununda bir değer olanlar ya da olmayanlar. |
| `ToggleFilter[T](name, label, query)` | Onay kutusu açıkken sorgunuzun seçtikleri. |
| `SelectFilter(...).Query(query)` | Seçilen değerler için sorgunuzun seçtikleri. |
<!-- /go -->
<!-- rust -->
| Filtre | Tuttuğu kayıtlar |
| --- | --- |
| `select_filter(name, label, column, choices)` | Sütunu seçilen bir değere sahip olanlar. |
| `select_filter_from(name, label, column, query, shown)` | Başka bir modelin seçilen kaydına (örneğin bir yazara) ait olanlar. |
| `date_filter(name, label, column)` | Sütunu iki gün arasında olanlar. |
| `yes_no_filter(name, label, yes, no)` | "Evet" koşulunu ya da "hayır" koşulunu sağlayanlar. |
| `empty_filter(name, label, column)` | Sütununda bir değer olanlar ya da olmayanlar. |
| `toggle_filter(name, label, condition)` | Onay kutusu açıkken koşulunuzun seçtikleri. |
| `custom_filter(name, label, choices, condition)` | Seçilen değerler için koşulunuzun seçtikleri. |
<!-- /rust -->

## Select

Bir select filtresi, sütunu seçilen değerlerden birine sahip kayıtları tutar. Seçeneklerden biri olmayan bir değer
reddedilir.

<!-- go -->
Filtrenin adı sütundur; bu sütun metin ya da tam sayı tutmalıdır.
<!-- /go -->
<!-- rust -->
Sütun etiketten sonra gelir, bu yüzden ad serbesttir.
<!-- /rust -->

Bir seçeneğin bir grup başlığı ve bir açıklaması da olabilir, seçenek devre dışı da bırakılabilir. Seçenekleri
[Select'ler ve ilişkiler](../../forms/selects/overview.md) anlatır.

## Başka bir modelin kaydı

Başka bir modelin kayıtlarından oluşan bir select, seçilen kayda ait kayıtları tutar; örneğin bir yazarın yazıları.
Seçenekleri sunucudan gelir ve sunucu kullanıcılar yazdıkça onlarda arar; bu yüzden uzun listelere uyar.

<!-- go -->
Filtrenin adı, diğer kaydın anahtarını tutan sütundur (burada `user_id`); `"name"` ise kullanıcının, insanların
gördüğü sütunudur. Son argüman seçilebilecek kayıtları daraltır; `nil` hepsini sunar:

```go fragment
larakit.SelectFilterFrom[models.Post, models.User]("user_id", "Author", "name",
	func(_ context.Context, q *model.Builder[models.User]) *model.Builder[models.User] {
		return q.WhereNotNull("team_id")
	})
```
<!-- /go -->
<!-- rust -->
`Post::user_id` diğer kaydın anahtarını tutan sütun, `User::name` ise kullanıcının, insanların gördüğü sütunudur.
Hangi kayıtların seçilebileceğine sorgu karar verir. Yalnızca bazılarını sunmak için onu daraltın:

```rust fragment
select_filter_from(
    "user_id",
    "Author",
    Post::user_id,
    || User::query().filter(User::team_id.expr().is_not_null()),
    User::name,
)
```
<!-- /rust -->

## Tarihler

Bir tarih filtresi, sütunu iki gün arasında olan kayıtları, iki gün de dahil olmak üzere tutar. Bir günden
itibaren ya da bir güne kadar her şeyi tutmak için günlerden biri boş bırakılabilir. Günler UTC gece yarısında
başlar. Sütun zamanda bir anı tutar ve boş olabilir.

## Evet ya da hayır

Evet-hayır filtresi, "Yes" ve "No" seçenekli bir select'tir. Etiketleri bu seçeneklerin adını değiştirir.

<!-- go -->
`YesNoFilter`, `true` ya da `false` tutan bir sütunu okur. `EmptyFilter` bir sütunda değer olup olmadığını sorar:
"Yes" sütunun null olmadığı kayıtları, "No" null olduklarını tutar.
<!-- /go -->
<!-- rust -->
`yes_no_filter` "evet" için bir koşul, "hayır" için bir koşul alır; böylece her şeyi sorabilir. `empty_filter` bir
sütunda değer olup olmadığını sorar: "Yes" sütunun null olmadığı kayıtları, "No" null olduklarını tutar.
<!-- /rust -->

## Toggle

Toggle bir onay kutusudur. Açıkken sorgunuzun seçtiği kayıtları tutar.

<!-- go -->
Sorgu isteğin context'ini alır, bu yüzden kimin giriş yaptığına göre değişebilir. Bu filtre, tabloya bakan kişinin
yazılarını tutar:

```go fragment
larakit.ToggleFilter[models.Post]("mine", "Only mine",
	func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		var id int64
		if u := auth.User[models.User](ctx); u != nil {
			id = u.ID
		}
		return q.WhereEq("user_id", id)
	})
```
<!-- /go -->
<!-- rust -->
Koşul isteği almaz, bu yüzden herkes için aynıdır. Kimin giriş yaptığına bağlı kayıtlar için kaynağın
[sorgusunu](../../resources/listing-records.md#ekrann-eritii-kaytlar) daraltın ya da bir [sekme](../overview.md#sekmeler) kullanın.
<!-- /rust -->

## Kendi filtreleriniz

<!-- go -->
Seçilen değerlerin hangi kayıtları tutacağına kendiniz karar vermek için bir select filtresine bir `Query` verin.
Filtrenin adı o zaman serbesttir: bir sütun olması gerekmez.

```go fragment
larakit.SelectFilter[models.Post]("reach", "Reach",
	larakit.Choice{Value: "small", Label: "Under 100 views"},
	larakit.Choice{Value: "large", Label: "100 views or more"},
).Query(func(_ context.Context, q *model.Builder[models.Post], values []string) *model.Builder[models.Post] {
	if values[0] == "small" {
		return q.Where("views", "<", 100)
	}
	return q.Where("views", ">=", 100)
})
```
<!-- /go -->
<!-- rust -->
Seçilen değerlerin hangi kayıtları tutacağına kendiniz karar vermek için `custom_filter` kullanın. Seçenekleri ve
seçilen değerleri bir koşula çeviren bir fonksiyonu alır.

```rust fragment
custom_filter(
    "reach",
    "Reach",
    [
        Choice::new("small", "Under 100 views"),
        Choice::new("large", "100 views or more"),
    ],
    |values| {
        if values[0] == "small" {
            Post::views.lt(100)
        } else {
            Post::views.ge(100)
        }
    },
)
```
<!-- /rust -->

`values` seçilen değerleri tutar: bir tane ya da filtre birden çok değer alıyorsa birkaç tane. Hiçbir zaman boş
değildir ve Larakit her değerin seçeneklerden biri olduğunu zaten denetlemiştir.
