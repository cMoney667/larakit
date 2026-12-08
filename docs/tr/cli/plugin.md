---
title: larakit plugin
description: Plugin'leri ekleyin, güncelleyin, başlatın ve denetleyin.
---

# larakit plugin

## plugin add

<!-- go -->
```bash
npx larakit plugin add <module | git URL | folder> [--version v1.2.3] [--force] [--lang go|rust]
```
<!-- /go -->
<!-- rust -->
```bash
npx larakit plugin add <crate | git URL | folder> [--version v1.2.3] [--force] [--lang go|rust]
```
<!-- /rust -->

Bir deponun klasöründeki bir plugin, deponun git URL'si ve ardından klasörle adlandırılır, örneğin
`https://github.com/larakitdev/larakit/plugins/stars`.
<!-- rust -->
`cargo add` depoyu ve o klasördeki crate'i getirir. Birkaç crate barındıran bir depoda yalnızca depoyu verirseniz
pluginin crate'i, `Cargo.toml` dosyasının yanında `larakit.json` olandır; birden fazlasında varsa komut, birini
seçmeniz için klasörlerini listeler.
<!-- /rust -->

Projeye bir plugin ekler:

1. Onu <!-- go -->`go get`<!-- /go --><!-- rust -->`cargo add`<!-- /rust --> ile getirir.
2. `ui` klasörünü, `larakit.json` dosyası yanında olacak şekilde `resources/js/larakit/plugins/<id>/` içine kopyalar.
3. Onu `resources/js/app.tsx` içinde import eder ve `larakit({ plugins: [...] })` çağrısına verir.
4. Panele ekler, <!-- go -->`Plugins: []*larakit.Plugin{stars.Plugin()}`<!-- /go --><!-- rust -->`.plugin(larakit_stars::plugin())`<!-- /rust -->.
   Plugin'in fonksiyonu argüman alıyorsa bunun yerine eklenecek satırı "Do this yourself" altında yazdırır ve 1
   koduyla çıkar.
5. Doctor'ı çalıştırır.

npm adımı yoktur: plugin'in `ui` klasörünü projenizin Vite'ı geri kalanla birlikte build eder. Kopyalar sizin
kodunuz değildir; bu yüzden komut, projenin linter'ından ve formatter'ından `resources/js/larakit/plugins/` klasörüne
dokunmamalarını ister. Bir adım başarısız olursa her dosyayı geri getirir.

| Seçenek | Ne yapar |
|---|---|
| `--version v1.2.3` | Getirilecek sürüm; git URL'si için bir etiket. Varsayılan en sonuncusudur |
| `--force` | `ui` klasörünü başka bir şey içeren bir klasörün üzerine kopyalar |
| `--lang go`, `--lang rust` | Bir dizinde ikisi de varsa projenin dili |

`ui` klasörü olmayan bir plugin reddedilir. Bkz. [Plugin'ler](../plugins/using.md).

## plugin update

```bash
npx larakit plugin update [id...] [--version v1.2.3] [--force] [--lang go|rust]
```

Adını verdiğiniz plugin'leri ya da hepsini günceller ve değiştiyse `ui` klasörlerini yeniden kopyalar. Her
plugin'in eski ve yeni sürümünü yazdırır. Elle değiştirilmiş bir kopya, `--force` vermediğiniz sürece, değişen
dosyaların adları verilerek korunur.

## plugin new

```bash
npx larakit plugin new <id> [--lang go,rust] [--module github.com/you/larakit-id] [--local path]
```

Yeni bir dizinde, `larakit-<id>`, bir plugin oluşturur. İçinde bir `larakit.json`, örnek olarak bir sütun, bir alan,
bir widget, bir sayfa ve bir route içeren sunucu kodu ve `ui/` içinde tarayıcı kısmı vardır: `ui/index.tsx`,
`@larakit/react` paketinden `definePlugin({ ... })` export eder. Plugin'in kendi `package.json` dosyası yalnızca
tiplerinin ihtiyaç duyduklarını içerir; uygulamalar klasörü `larakit plugin add` ile kopyalar. Id küçük harflerden,
rakamlardan ve tekli tirelerden oluşur ve bir harfle başlar.

<!-- go -->
| Seçenek | Ne yapar |
|---|---|
| `--lang go,rust` | Plugin'in dilleri: `go`, `rust` ya da `go,rust`. Varsayılan ikisi de |
| `--module path` | Go modül yolu. Varsayılan `example.com/larakit-<id>` |
| `--local path` | Yayınlanmış paketlerin yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |

Sırada ne çalıştırılacağını yazdırır:

```bash
cd larakit-<id>
go mod tidy
npm install
npx larakit plugin test
```
<!-- /go -->
<!-- rust -->
| Seçenek | Ne yapar |
|---|---|
| `--lang go,rust` | Plugin'in dilleri: `go`, `rust` ya da `go,rust`. Varsayılan ikisi de |
| `--local path` | Yayınlanmış paketlerin yerine bu bilgisayardaki bir Larakit checkout'unu kullanır |

Sırada ne çalıştırılacağını yazdırır:

```bash
cd larakit-<id>
npm install
npx larakit plugin test
```
<!-- /rust -->

`npm install` yalnızca `ui/` tiplerini kontrol etmek için oradadır. Her parçayı [Plugin'ler](../plugins/using.md), sayfayı
da [Sayfalar](../configuration/pages.md) anlatır.

## plugin test

```bash
npx larakit plugin test [directory] [--skip go,rust]
```

Bir dizindeki, varsayılan olarak geçerli dizindeki plugin'i test eder. Her adım için `ok`, `FAIL`, `warn` ya da
`skip` yazdırır ve bir adım başarısız olduysa 1 koduyla çıkar.

1. `larakit.json` dosyasını okur ve kontrol eder: adlar, protokol, diller ve adını verdiği `ui` klasörü.
2. `ui` klasörünü kontrol eder. Bir uygulama yalnızca klasörü kopyaladığından, klasör yalnızca `react`,
   `@inertiajs/react`, `@larakit/react`, `@larakit/core` ve kendi dosyalarını import edebilir. `index.tsx` bir
   default export içerir. `larakit.json` dosyasının listelediği adları çizer. CSS'i başka bir siteden hiçbir şey
   yüklemez.
3. `ui/` tiplerini `tsc --noEmit` ile kontrol eder. Önce plugin'de `npm install` çalıştırın; orada TypeScript yoksa
   adım atlanır.
<!-- go -->
4. `go vet ./...` ve `go test ./...` çalıştırır. Hiçbir test plugin'in `Check()` fonksiyonunu çağırmıyorsa uyarır.
   Uygulamanızın içindeki bir plugin'in kendi `go.mod` dosyası yoktur: bu durumda komut uygulamanınkini üstteki bir
   klasörde bulur ve `go vet` ile `go test` komutlarını plugin'in klasörü üzerinde çalıştırır.
<!-- /go -->
<!-- rust -->
4. `cargo test` çalıştırır. Hiçbir test plugin'in `check()` fonksiyonunu çağırmıyorsa uyarır. Uygulamanızın içindeki
   bir plugin'in kendi `Cargo.toml` dosyası yoktur: bu durumda komut uygulamanınkini üstteki bir klasörde bulur ve
   `cargo test` komutunu bütün uygulama üzerinde çalıştırır.
<!-- /rust -->

| Seçenek | Ne yapar |
|---|---|
| `--skip go,rust` | Bu dillerin adımlarını atlar |

Bu, plugin'in kodunu çalıştırır; bu yüzden yalnızca güvendiğiniz kodu test edin.
