---
title: Kurulum
description: Bir Laravel projesine tek komutla ya da elle bir Larakit paneli ekleyin ve çalıştırın.
---

# Kurulum

<!-- go -->
Bu sayfa bir Laravel Go uygulamasına `/admin` adresinde bir panel ekler. Hepsini tek bir komut yapar;
[Elle kurulum](manual-installation.md) sayfası, komutun değiştiremediği projeler için attığı her adımı gösterir.
<!-- /go -->
<!-- rust -->
Bu sayfa bir Laravel Rust uygulamasına `/admin` adresinde bir panel ekler. Hepsini tek bir komut yapar;
[Elle kurulum](manual-installation.md) sayfası, komutun değiştiremediği projeler için attığı her adımı gösterir.
<!-- /rust -->

`laravel new` ile oluşturulmuş, React frontend'i olan bir uygulamayla başlayın. Gereken sürümler için
[Tanıtım](overview.md#neye-ihtiya-duyar) sayfasına bakın.

## Komutla

Projenin dizininde şunu çalıştırın:

```bash
npx larakit@latest install
```

`@latest`, `npx`'in sakladığı eski bir kopyayı değil en yeni sürümü çalıştırır; bkz. [Komut satırı](../cli/overview.md).

Yalnızca `larakit` yazmak için, örneğin `larakit install`, komutu bunun yerine bir kez kurun ve her sürümden sonra
yeniden çalıştırın:

```bash
npm install -g larakit
```

Komut üç soru sorar. Varsayılanı almak için Enter'a basın:

1. **Panel path**: panelin adresi, `/admin`.
2. **Enable roles and permissions?**: rollerin veritabanında tutulup tutulmayacağı. Varsayılan No'dur; bkz.
   [Roller](#roller).
3. **First admin**: ilk giriş yapacak kişinin e-postası, adı ve şifresi. E-posta ve ad varsayılan olarak git
   ayarlarınızdakilerdir. Şifreyi boş bırakırsanız rastgele bir şifre üretilir ve sonda bir kez gösterilir.

Ardından her adımı çalışırken gösterir:

<!-- go -->
```text
┌  Larakit 0.5.1 · Laravel Go
│
◆  Larakit added          go.mod · @larakit/core · @larakit/react
◆  Panel created          admin/admin.go
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Built                  8.4s
◆  Database ready         5 migrations ran
◆  Admin created          ada@example.com
│
└  Ready. Run laravel dev, then open http://localhost:8000/admin
```
<!-- /go -->
<!-- rust -->
```text
┌  Larakit 0.5.1 · Laravel Rust
│
◆  Larakit added          Cargo.toml · @larakit/core · @larakit/react
◆  Panel created          src/admin.rs
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Built                  28.9s
◆  Database ready         5 migrations ran
◆  Admin created          ada@example.com
│
└  Ready. Run laravel dev, then open http://localhost:8000/admin
```
<!-- /rust -->

Adımlar şunlardır:

<!-- go -->
1. **Larakit added**: `go get github.com/larakitdev/larakit-go@v0.5.1`; ayrıca `package.json` içine `@larakit/core`
   ve `@larakit/react`, projenin kullandığı paket yöneticisiyle (lock dosyasından bulunur) kurulur.
2. **Panel created**: panel dosyası `admin/admin.go` ve `bootstrap/app.go` içinde `admin.Panel()`.
3. **Frontend ready**: panelin sayfaları `resources/js/pages/larakit/` içinde; `resources/js/app.tsx` ve
   `resources/css/app.css` içine birkaç satır.
4. **Built**: `go build`, ardından projenin `npm run build` komutu (ya da paket yöneticisindeki aynı script).
5. **Database ready**: `go run . migrate`.
6. **Admin created**: ilk yöneticinin adı, e-postası ve şifresiyle `go run . larakit:user`.
<!-- /go -->
<!-- rust -->
1. **Larakit added**: `cargo add larakit@=0.5.1`; ayrıca `package.json` içine `@larakit/core` ve `@larakit/react`,
   projenin kullandığı paket yöneticisiyle (lock dosyasından bulunur) kurulur.
2. **Panel created**: panel dosyası `src/admin.rs`, `src/lib.rs` içinde `pub mod admin;` ve `src/app.rs` içinde
   `with_providers` altında panel.
3. **Frontend ready**: panelin sayfaları `resources/js/pages/larakit/` içinde; `resources/js/app.tsx` ve
   `resources/css/app.css` içine birkaç satır.
4. **Built**: `cargo build`, ardından projenin `npm run build` komutu (ya da paket yöneticisindeki aynı script).
5. **Database ready**: `cargo run -- migrate`.
6. **Admin created**: ilk yöneticinin adı, e-postası ve şifresiyle `cargo run -- larakit:user`.
<!-- /rust -->

Sormasına gerek olmayanları kendisi bulur: dili, kullanıcı modelini ve açılacak adresi (`.env` içindeki `APP_URL`
değerinden). `.env` dosyası olmayan yeni bir proje, `.env.example` dosyasından yeni bir `APP_KEY` ile bir tane alır.

Migration'lar sormadan çalışır; yalnızca `APP_ENV` değeri `production` olduğunda komut sorar ve varsayılan No'dur.
Uygulamanızın kendi `migrate` komutunu çalıştırır; hiçbir zaman reset ya da seeder çalıştırmaz.

### Bir şey başarısız olursa

**Built** adımına kadar olan bir adım başarısız olursa, komut kırmızı bir `✗` ile nedenini gösterir ve her dosyayı
eski hâline getirir: "All changes were rolled back." Sorunu düzeltip komutu yeniden çalıştırın.

Veritabanına ulaşılamazsa panel kurulu kalır:

```text
▲  Database skipped       Can't connect. Check DB_* in .env, then run npx larakit install again.
```

`npx larakit install` komutunu yeniden çalıştırmak yalnızca eksik olanı yapar (migration'lar ve ilk yönetici gibi),
kalanını "Already there" altında listeler.

### Soru sormadan

Bir script'te ya da CI'da `--yes` bütün varsayılanları alır ve hiçbir şey sormaz. İlk yönetici yalnızca onu
belirttiğinizde oluşturulur:

```bash
npx larakit install --yes --roles --admin-email ada@example.com --admin-name "Ada Lovelace"
```

`--admin-password` verilmezse şifre rastgeledir ve bir kez gösterilir. Şifrenin shell geçmişinize düşmemesi için
flag yerine `LARAKIT_ADMIN_PASSWORD` değişkenini ayarlayın.

Komutun hiçbir şeyi değiştirmeden ne yapacağını görmek için şunu çalıştırın:

```bash
npx larakit install --dry-run
```

Oluşturacağı ya da değiştireceği her dosyayı ve çalıştıracağı her komutu listeler.

| Seçenek | Ne yapar |
|---|---|
| `--path /admin` | Panelin adresi: küçük harfler, rakamlar ve tireler, örneğin `/admin` ya da `/blog/admin` |
| `--roles`, `--no-roles` | Rolleri ve izinleri veritabanında tutar ya da tutmaz |
| `--admin-email`, `--admin-name`, `--admin-password` | İlk yönetici. Ad varsayılan olarak e-postanın ilk kısmıdır |
| `--yes`, `-y` | Varsayılanları alır ve hiçbir şey sormaz |
| `--dry-run` | Dosyaları ve komutları listeler, hiçbir şeyi değiştirmez |
| `--migrate`, `--no-migrate` | Production'da migration'ları sormadan çalıştırır ya da atlar |
| `--scaffold-only` | Dosyaları yazar ve hiçbir şey çalıştırmaz: paket, build, migration ya da yönetici yok |
| `--local path` | Yayınlanmış paketlerin yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |
| `--lang go`, `--lang rust` | Projede ikisi de varsa projenin dili |

Her seçeneğin ayrıntıları [Komut satırı](../cli/install.md) sayfasındadır.

## Uygulamayı çalıştırmak

Geliştirme sırasında uygulamayı şununla başlatın:

```bash
laravel dev
```

Sunucuyu, bir kuyruk worker'ını ve Vite'ı birlikte çalıştırır. `http://localhost:8000/admin` adresini (ya da
projenizin `APP_URL` değerini) açın ve ilk yönetici olarak giriş yapın. Pano iki başlangıç widget'ını gösterir.

Panelin bir dosyasını kaydettiğinizde sunucu yeniden başlar ve tarayıcı yenilenir. `resources/js` içindeki bir
bileşeni değiştirdiğinizde Vite sayfayı anında günceller.

Production için frontend'i ve uygulamayı build edin:

<!-- go -->
```bash
npm run build
go build -o app .
```
<!-- /go -->
<!-- rust -->
```bash
npm run build
cargo build --release
```
<!-- /rust -->

`npm run build` bundle'ı, panelin sayfalarının yüklediği `public/build/` klasörüne yazar. Server-side rendering için
`INERTIA_SSR=true` ayarlayın, bunun yerine `npm run build:ssr` ile build edin ve uygulamanın yanında
`node bootstrap/ssr/app.js` çalıştırın.

## Roller

Yazıldığı hâliyle panel giriş yapmış herkesi içeri alır ve içeride herkes her şeyi yapabilir. Kimin neyi görüp
değiştirebileceğine karar vermek için kodda kurallar yazın ya da rolleri veritabanında tutun. Soruya evet
dediğinizde ya da `--roles` verdiğinizde komut rolleri kurar. Bu durumda oluşturduğu ilk yönetici, her şeyi
yapabilen süper yöneticidir:

```bash
npx larakit install --roles --admin-email ada@example.com
```

Bu, panele `larakit:roles` satırlarının arasına, ilk yöneticinin id'siyle bir ayar ekler:

```go fragment
// Roller kimin neyi yapabileceğini veritabanında tutar. Süper yöneticiler, kullanıcı id'leriyle, her şeyi yapabilir.
Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
```

```rust fragment
// Roller kimin neyi yapabileceğini veritabanında tutar. Süper yöneticiler, kullanıcı id'leriyle, her şeyi yapabilir.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
```

Panel, üç tablosunun migration'ını kendisi getirir. Rolü olmayan biri boş bir panel görür.

Rolleri daha sonra `npx larakit roles install` ile açabilir, `npx larakit roles remove` ile kapatabilirsiniz.
Kaldırmak tabloları ve satırlarını korur. Rolleri, koddaki kuralları ve bir rolün nasıl verileceğini
[İzinler](../users/permissions.md) sayfası anlatır.

## Sorun giderme

<!-- go -->
- **"This installer targets Laravel Go 0.2.x".** Larakit go.laravel.com v0.2 ister. Önce uygulamayı
  [Laravel Go yükseltme rehberi](https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md) ile yükseltin.
- **"Do this first, then run npx larakit install again".** Komut paneli nereye kaydedeceğini ya da ihtiyaç duyduğu
  bir frontend dosyasını (`package.json`, `resources/js/app.tsx`, `resources/css/app.css`, `vite.config.ts`)
  bulamadı. Hiçbir şeyi değiştirmedi. Listelenen adımları [elle](manual-installation.md) yapın ya da `laravel new` ile oluşturulmuş
  bir uygulamayla başlayın.
- **Vendor'lanmış bağımlılıklar.** `vendor/` klasörü olan bir projede, komutu çalıştırmadan önce Larakit'i `go get`
  ile ekleyin ve klasörü `go mod vendor` ile yenileyin.
- **Alternatif bir modül dosyası.** Komut `GOFLAGS` içindeki `-modfile` değerini reddeder. Komutu uygulamanın kendi
  `go.mod` dosyasıyla çalıştırın.
<!-- /go -->
<!-- rust -->
- **"This installer targets Laravel Rust 0.2.x".** Larakit laravel-rust 0.2 ister. Önce uygulamayı
  [Laravel Rust yükseltme rehberi](https://github.com/laravel/rust-framework/blob/0.x/UPGRADE.md) ile yükseltin.
- **"Do this first, then run npx larakit install again".** Komut paneli nereye kaydedeceğini ya da ihtiyaç duyduğu
  bir frontend dosyasını (`package.json`, `resources/js/app.tsx`, `resources/css/app.css`, `vite.config.ts`)
  bulamadı. Hiçbir şeyi değiştirmedi. Listelenen adımları [elle](manual-installation.md) yapın ya da `laravel new` ile oluşturulmuş
  bir uygulamayla başlayın.
- **"Database skipped: Set default-run in Cargo.toml".** Birden fazla binary'si olan bir paket, komutun hangisinin
  uygulama olduğunu bilmesi için `Cargo.toml` içinde `default-run` ister. Bunu ayarlayıp komutu yeniden çalıştırın.
- **"The existing larakit dependency is optional".** `Cargo.toml` içindeki bağımlılığı normal bir bağımlılık yapın,
  sonra komutu yeniden çalıştırın.
<!-- /rust -->
- **"Database skipped".** Veritabanı cevap vermedi. `.env` içindeki `DB_*` ayarlarını kontrol edin, veritabanını
  başlatın ve `npx larakit install` komutunu yeniden çalıştırın: migration'ları çalıştırır ve ilk yöneticiyi ekler.
- **"Another installation is in progress".** Yarıda kesilen bir çalıştırma geride `.larakit-install.lock` dosyasını
  bırakabilir. Başka bir kurulumun çalışmadığından emin olun, dosyayı silin ve komutu yeniden çalıştırın.
- **Panelin stili yok.** Frontend build edilmemiş ya da `resources/css/app.css` içinde `@larakit/react/theme.css`
  eksik. `laravel dev` ya da `npm run build` çalıştırın. `npx larakit doctor` paketleri, sayfaları ve `larakit()`
  çağrısını kontrol eder.
- **Kimse giriş yapamıyor.** `npx larakit make user` ile birini ekleyin. Bkz. [Giriş yapmak](../configuration/sign-in.md).

## Sırada ne var

- [İlk ekranınız](../guides/first-resource.md): blog yazıları için adım adım bir ekran kurun. Ya da
  `npx larakit make resource Post` ile bir tane iskeletini oluşturun (bkz. [Komut satırı](../cli/make.md#make)).
- [0.4'ten yükseltme](upgrading.md): Larakit 0.4 kullanan bir proje için.
- Larakit'in Claude Code, Cursor ya da Codex için AI agent skill'lerini `npx larakit skills install` ile kurun (bkz.
  [Komut satırı](../cli/tools.md#skills)).
