---
title: larakit upgrade
description: Bir projeyi yeni bir Larakit sürümüne taşıyın; komutun her seçeneği.
---

# larakit upgrade

```bash
npx larakit upgrade [--dry-run] [--yes] [--local path] [--from 0.4.5] [--no-build] [--lang go|rust]
```

Projeyi bu komutun Larakit sürümüne (`npx larakit --version`) taşır; bu yüzden `npx larakit@latest upgrade` olarak
çalıştırın: `npx`'in sakladığı eski bir kopya projeyi ancak kendi sürümüne kadar taşır. <!-- go -->Go modülü<!-- /go --><!-- rust -->`larakit` crate'i<!-- /rust -->,
`@larakit/core` ve `@larakit/react` birlikte, her seferinde bir sürüm ilerler ve her sürümün kendi kod değişiklikleri listesi vardır. Projenin bulunduğu sürüm <!-- go -->`go.mod`<!-- /go --><!-- rust -->`Cargo.toml`<!-- /rust -->
dosyasından gelir; okunamazsa `--from` belirler.

Kodu yalnızca değişiklikten emin olduğu yerde değiştirir. Diğer her şey dosyası ve satırıyla bir "Do this yourself"
listesine gider. Yazmadan önce her değişikliği dosya:satır biçiminde eski ve yeni metinle gösterir ve "Continue?"
diye sorar. Git'te commit'lenmemiş değişiklikler varsa, yükseltmenin kendi değişiklikleri kolay görünsün diye önce
uyarır.

<!-- go -->
```text
┌  Larakit 0.4.5 → 0.5.3 · Laravel Go
│
◇  These code changes will be made:
│  admin/admin.go:16    Login: "/login" / Logout  →  Auth: larakit.AppAuth("/login")
│  admin/admin.go:17    Logout: "/logout" removed
│  admin/admin.go:19    CSP: larakit.DefaultCSP removed (no default policy in 0.5: the app sets its own)
│
◆  Packages updated       go.mod · @larakit/core · @larakit/react
◆  Code updated           1 file
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Copies refreshed       2 pages
◆  Built                  9.1s
│
▲  Do this yourself:
│  admin/admin.go:17    Logout: "/logout" was removed. Add a POST route that signs out, then write
│                       Auth: larakit.AppAuth("/login").Logout("/logout").
│
└  Upgraded to 0.5.3: finish the list above.
```
<!-- /go -->
<!-- rust -->
```text
┌  Larakit 0.4.5 → 0.5.3 · Laravel Rust
│
◇  These code changes will be made:
│  src/admin.rs:14      .login("/login") / .logout()  →  .auth(larakit::app_auth("/login"))
│  src/admin.rs:15      .logout::<User>() removed
│  src/admin.rs:18      .csp(larakit::CSP) removed (no default policy in 0.5: the app sets its own)
│
◆  Packages updated       Cargo.toml · @larakit/core · @larakit/react
◆  Code updated           1 file
◆  Frontend ready         Inertia · React · resources/js/pages/larakit
◆  Copies refreshed       2 pages
◆  Built                  38.5s
│
▲  Do this yourself:
│  src/admin.rs:15      .logout::<User>() was removed. Add a POST route that signs out, then write
│                       .auth(larakit::app_auth("/login").logout("/logout")).
│
└  Upgraded to 0.5.3: finish the list above.
```
<!-- /rust -->

0.4'ten 0.5'e şunları değiştirir:

<!-- go -->
| 0.4 | 0.5 |
|---|---|
| `Login: "/login"` | `Auth: larakit.AppAuth("/login")`. Bir `Logout` ayarı listeye gider |
| `CSP: larakit.DefaultCSP` | Kaldırılır, kullanılmaz hâle gelen import'la birlikte: uygulamanın kendi başlıkları geçerli olur |
| `Favicon` | Uygulamanın root view'ında bir `<link rel="icon">` |
| `Theme.Stylesheets` | `resources/css/app.css` içinde bir `@import`; `public/` altındaki bir dosya `resources/css/` içine kopyalanır |
| `Plugin.Files` ve onun `//go:embed` satırı | Kaldırılır: plugin'in `ui` klasörünü Vite build eder |
| Bir plugin'in `larakit.json` dosyasındaki `script` ve `style` | Projeye kopyalanan, başlangıç için bir `ui/index.tsx` ile `"ui": "ui"`; eski script'i taşımak listeye gider |
| Gömülü arayüz | [install](install.md) komutunun frontend'i: Inertia, React, ince sayfalar ve `app.tsx` içinde `larakit({ ... })` |
| `panel-ui/` override'ları | `resources/js/larakit/components/parts/` içinde, `Parts` ile parçalarına verilen bileşenler. Klasör yalnızca içinde hiçbir şey düzenlenmemişse kaldırılır |
| `public/` içindeki `theme publish` çıktısı | `app.css` içinden import edilen `resources/css/larakit-theme.css` |
<!-- /go -->
<!-- rust -->
| 0.4 | 0.5 |
|---|---|
| `.login("/login")` | `.auth(larakit::app_auth("/login"))`. Bir `.logout(...)` listeye gider |
| `larakit::CSP` | Kaldırılır, `use` satırıyla birlikte: uygulamanın kendi başlıkları geçerli olur |
| `.favicon(...)` | Uygulamanın root view'ında bir `<link rel="icon">` |
| `Theme { stylesheets: ... }` | `resources/css/app.css` içinde bir `@import`; `public/` altındaki bir dosya `resources/css/` içine kopyalanır |
| `Plugin::files(...)` | Kaldırılır, `laravel::embed` use'uyla birlikte: plugin'in `ui` klasörünü Vite build eder |
| Bir plugin'in `larakit.json` dosyasındaki `script` ve `style` | Projeye kopyalanan, başlangıç için bir `ui/index.tsx` ile `"ui": "ui"`; eski script'i taşımak listeye gider |
| Gömülü arayüz | [install](install.md) komutunun frontend'i: Inertia, React, ince sayfalar ve `app.tsx` içinde `larakit({ ... })` |
| `panel-ui/` override'ları | `resources/js/larakit/components/parts/` içinde, `.part(...)` ile parçalarına verilen bileşenler. Klasör yalnızca içinde hiçbir şey düzenlenmemişse kaldırılır |
| `public/` içindeki `theme publish` çıktısı | `app.css` içinden import edilen `resources/css/larakit-theme.css` |
<!-- /rust -->

İnce sayfaları ve plugin'lerin `ui` klasörlerini de yeniden kopyalar. Değiştirmediğiniz bir kopyanın yerine yenisi
konur. Değiştirdiğiniz bir kopya korunur, yeni dosya yanına `<name>.new` olarak konur ve özet kaç satırın farklı
olduğunu söyler.

Sonda projeyi build eder ve [doctor](tools.md#doctor) komutunu çalıştırır. Bir adım ya da build başarısız olursa her dosyayı
geri getirir: "All changes were rolled back." Yükseltilmiş bir projede yeniden çalıştırmak hiçbir şeyi değiştirmez.

Proje yalnızca çalışan komutun sürümüne taşınır. Proje sunucu tarafında ya da `@larakit/react`'te zaten daha yeni
bir Larakit'teyse komut durur ve `npx larakit@latest upgrade` çalıştırmanızı söyler.

Larakit, Laravel'in minor sürümüyle birlikte ilerler: Larakit 0.5.3, Laravel 0.3 ister. Uygulama başka bir Laravel
sürümündeyse komut hiçbir şeyi değiştirmeden durur ve önce Laravel'i yükseltmenizi söyler: agent'ınızdan Laravel'in
upgrade skill'ini kullanmasını isteyin, sonra `npx larakit@latest upgrade`'i yeniden çalıştırın.

| Seçenek | Ne yapar |
|---|---|
| `--dry-run` | Kod değişikliklerini, dosyaları, komutları ve "Do this yourself" listesini gösterir, hiçbir şeyi değiştirmez |
| `--yes`, `-y` | Hiçbir şey sormaz |
| `--local path` | [install](install.md) gibi, bu bilgisayardaki bir Larakit checkout'unu kullanır |
| `--from 0.4.5` | Okunamadığında projenin bulunduğu sürüm |
| `--no-build` | Build'i ve doctor'ı atlar; örneğin CI'da ya da projenin build edilemediği yerde |
| `--lang go`, `--lang rust` | Projenin dili. Yalnızca bir dizinde ikisi de varsa gerekir |
