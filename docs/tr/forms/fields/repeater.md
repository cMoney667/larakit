---
title: Repeater
description: Her birinin kendi alanları olan bir öğe listesi, örneğin bir siparişin satırları.
---

# Repeater

Repeater, her birinin kendi alanları olan öğelerden oluşan bir listeyi düzenler; örneğin bir siparişin satırları.
Öğeler alt alta kartlar ya da küçük bir tablonun satırları olarak görünür.

<!-- go -->
| Metot | Ne yapar |
| --- | --- |
| `Table()` | Öğeleri kart yerine bir tablonun satırları olarak gösterir. |
| `ItemLabel(key)` | Bir alanın değerini her kartın başlığı olarak kullanır. |
| `Collapsible()`, `Collapsed()` | Kartların kapatılabilmesini sağlar ya da onları başta kapalı tutar. |
| `Cloneable()` | Bir öğenin kopyalanabilmesini sağlar. |
| `Reorderable()` | Öğelerin sürüklenerek yeniden sıralanmasını sağlar. |
| `AddLabel(s)` | Öğe ekleyen butonun etiketi. |
| `MinItems(n)`, `MaxItems(n)` | En az ve en çok öğe sayısı. |
<!-- /go -->
<!-- rust -->
| Metot | Ne yapar |
| --- | --- |
| `table()` | Öğeleri kart yerine bir tablonun satırları olarak gösterir. |
| `item_label(key)` | Bir alanın değerini her kartın başlığı olarak kullanır. |
| `collapsible()`, `collapsed()` | Kartların kapatılabilmesini sağlar ya da onları başta kapalı tutar. |
| `cloneable()` | Bir öğenin kopyalanabilmesini sağlar. |
| `reorderable()` | Öğelerin sürüklenerek yeniden sıralanmasını sağlar. |
| `add_label(s)` | Öğe ekleyen butonun etiketi. |
| `min_items(n)`, `max_items(n)` | En az ve en çok öğe sayısı. |
<!-- /rust -->

```go fragment
larakit.Repeater("items", "Items",
	larakit.TextInput("sku", "SKU").Required(),
	larakit.TextInput("quantity", "Quantity").Integer().Min(1).Required(),
).Table().Reorderable().AddLabel("Add item").MinItems(1).MaxItems(50),
```

```rust fragment
repeater(
    "items",
    "Items",
    [
        text_input("sku", "SKU", nothing).required(),
        text_input("quantity", "Quantity", nothing).integer().min(1).required(),
    ],
    |o: &Invoice| serde_json::to_value(&o.items).unwrap_or_default(),
)
.table()
.reorderable()
.add_label("Add item")
.min_items(1)
.max_items(50),
```

Değer, her öğe için bir tane olmak üzere nesnelerden oluşan bir listedir; bu yüzden sütun bir JSON sütunudur ve
input bir liste tutar. Kurallarınız bir öğenin bir alanını reddettiğinde hata o öğenin o alanının altında görünür.
Bkz. [doğrulama hataları](../validation.md).

Bir repeater başka bir repeater ya da dosya alanı içeremez.
