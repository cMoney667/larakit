---
title: larakit roles
description: Rolleri ve izinleri veritabanında tutun ya da koddaki izinlere geri dönün.
---

# larakit roles

## roles install

```bash
npx larakit roles install [--super id,id] [--lang go|rust] [--yes] [--migrate | --no-migrate]
```

`larakit install` ile oluşturulmuş bir panelde rolleri, onları yöneten [Roller ekranı](../users/roles.md#roller-ekran)
ile birlikte açar. Rol ayarını panel dosyasının `// larakit:roles` ve `// larakit:roles end` satırları arasına yazar
ve ekranı açar:

<!-- go -->
```go fragment
p := &larakit.Panel{
	// ...
	// larakit:roles
	// Roles keep who may do what in the database. Super admins may do everything, by their user id.
	Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
	// larakit:roles end
}
// The Roles screen manages the roles and what each may do, from the menu.
return p.RolesScreen()
```

Ekran panelin üzerine eklenebilsin diye panel `p` içinde tutulur: `return &larakit.Panel{...}`, `p := &larakit.Panel{...}` olur.
<!-- /go -->
<!-- rust -->
```rust fragment
// larakit:roles
// Roles keep who may do what in the database. Super admins may do everything, by their user id.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
// The Roles screen manages the roles and what each may do, from the menu.
.roles_screen()
// larakit:roles end
```
<!-- /rust -->

| Seçenek | Ne yapar |
|---|---|
| `--super id,id` | Süper yöneticilerin kullanıcı id'leri. Verilmezse komut sorar |
| `--lang go`, `--lang rust` | Bir dizinde ikisi de varsa projenin dili |
| `--yes`, `-y` | Dosyayı sormadan değiştirir |
| `--no-migrate` | Migration'ları çalıştırmaz; onları siz çalıştırırsınız |
| `--migrate` | `APP_ENV` `production` olduğunda da migration'ları çalıştırır; aksi hâlde sorar |

Bir kullanıcı id'si harflerden, rakamlardan ve `@ . _ + -` karakterlerinden oluşur. Süper yönetici yoksa komut
uyarır: henüz kimsenin rolü yoktur, dolayısıyla panel herkes için boştur. Panel dosyasında `larakit:roles` satırları
yoksa komut ayarı yazdırır, siz kendiniz eklersiniz. Roller ve ekran zaten açıksa hiçbir şey değişmez; roller,
eski bir `larakit` sürümünün bıraktığı gibi ekransız açıksa yalnızca ekranı açar. Ardından "Roles" menüde,
`/admin/roles` adresindedir.

Ardından rollerin tablolarını oluşturan migration'ları çalıştırır
(<!-- go -->`go run . migrate`<!-- /go --><!-- rust -->`cargo run -- migrate`<!-- /rust -->). `--no-migrate` ile,
veritabanı cevap vermediğinde ya da `APP_ENV` `production` olup sorusunu cevaplayan kimse olmadığında bunu size bırakır
ve söyler: migration'lar çalışana kadar Roles ekranı hata verir. Rolleri [İzinler](../users/permissions.md) sayfası
anlatır.

## roles remove

```bash
npx larakit roles remove [--lang go|rust] [--yes]
```

`// larakit:roles` ve `// larakit:roles end` arasındaki satırları boşaltarak rolleri yeniden kapatır ve
`roles install` komutunun açtığı Roller ekranını da onlarla birlikte kaldırır.
`larakit_roles`, `larakit_role_permissions` ve `larakit_role_users` tabloları satırlarıyla birlikte yerinde kalır;
gitmelerini istiyorsanız kendiniz silin.

Süper yöneticileri değiştirmek için `roles remove`, ardından `roles install --super ...` çalıştırın ya da dosyadaki
ayarı düzenleyin.
