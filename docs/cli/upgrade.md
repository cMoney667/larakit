---
title: larakit upgrade
description: Move a project to a new Larakit version, and every option of the command.
---

# larakit upgrade

```bash
npx larakit upgrade [--dry-run] [--yes] [--local path] [--from 0.4.5] [--no-build] [--lang go|rust]
```

Moves the project to the Larakit version of this command (`npx larakit --version`), so run it as
`npx larakit@latest upgrade`: an older copy that `npx` kept moves the project only as far as its own version. The <!-- go -->Go module<!-- /go --><!-- rust -->`larakit` crate<!-- /rust -->,
`@larakit/core` and `@larakit/react` move together, one version at a time, and each version has its own list of code changes. The version the project is on
comes from <!-- go -->`go.mod`<!-- /go --><!-- rust -->`Cargo.toml`<!-- /rust -->; `--from` sets it when it can't be read.

It changes code only where it is sure of the change. Everything else goes to a "Do this yourself" list, with the file
and the line. Before it writes, it shows each change as file:line with the old and the new text, and asks
"Continue?". With uncommitted changes in git it warns first, so that the upgrade's own changes stay easy to see.

<!-- go -->
```text
┌  Larakit 0.4.5 → 0.5.2 · Laravel Go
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
└  Upgraded to 0.5.2: finish the list above.
```
<!-- /go -->
<!-- rust -->
```text
┌  Larakit 0.4.5 → 0.5.2 · Laravel Rust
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
└  Upgraded to 0.5.2: finish the list above.
```
<!-- /rust -->

From 0.4 to 0.5 it changes:

<!-- go -->
| 0.4 | 0.5 |
|---|---|
| `Login: "/login"` | `Auth: larakit.AppAuth("/login")`. A `Logout` setting goes to the list |
| `CSP: larakit.DefaultCSP` | Removed, with the import it leaves unused: the application's own headers apply |
| `Favicon` | A `<link rel="icon">` in the application's root view |
| `Theme.Stylesheets` | An `@import` in `resources/css/app.css`; a file under `public/` is copied to `resources/css/` |
| `Plugin.Files` and its `//go:embed` | Removed: the plugin's `ui` folder is built by Vite |
| `script` and `style` in a plugin's `larakit.json` | `"ui": "ui"` with a starting `ui/index.tsx`, copied into the project; porting the old script goes to the list |
| The embedded UI | The frontend of [install](install.md): Inertia, React, the thin pages and `larakit({ ... })` in `app.tsx` |
| `panel-ui/` overrides | Components in `resources/js/larakit/components/parts/`, given to their parts in `Parts`. The folder goes only when nothing in it was edited |
| `theme publish` output in `public/` | `resources/css/larakit-theme.css`, imported from `app.css` |
<!-- /go -->
<!-- rust -->
| 0.4 | 0.5 |
|---|---|
| `.login("/login")` | `.auth(larakit::app_auth("/login"))`. A `.logout(...)` goes to the list |
| `larakit::CSP` | Removed, with its `use`: the application's own headers apply |
| `.favicon(...)` | A `<link rel="icon">` in the application's root view |
| `Theme { stylesheets: ... }` | An `@import` in `resources/css/app.css`; a file under `public/` is copied to `resources/css/` |
| `Plugin::files(...)` | Removed, with its `laravel::embed` use: the plugin's `ui` folder is built by Vite |
| `script` and `style` in a plugin's `larakit.json` | `"ui": "ui"` with a starting `ui/index.tsx`, copied into the project; porting the old script goes to the list |
| The embedded UI | The frontend of [install](install.md): Inertia, React, the thin pages and `larakit({ ... })` in `app.tsx` |
| `panel-ui/` overrides | Components in `resources/js/larakit/components/parts/`, given to their parts with `.part(...)`. The folder goes only when nothing in it was edited |
| `theme publish` output in `public/` | `resources/css/larakit-theme.css`, imported from `app.css` |
<!-- /rust -->

It also copies the thin pages and the plugins' `ui` folders again. A copy you didn't change is replaced. A copy you
changed is kept, with the new file beside it as `<name>.new`, and the summary says how many lines differ.

At the end it builds the project and runs the [doctor](tools.md#doctor). When a step or the build fails, it puts every file
back: "All changes were rolled back." Running it again on an upgraded project changes nothing.

The project moves only to the version of the command that runs. When the project is already on a newer Larakit,
on the server side or in `@larakit/react`, the command stops and says to run `npx larakit@latest upgrade`.

Larakit moves with Laravel's minor version: Larakit 0.5.3 needs Laravel 0.3. When the application is on another
Laravel version, the command stops before it changes anything and says to upgrade Laravel first: ask your agent to
use Laravel's upgrade skill, then run `npx larakit@latest upgrade` again.

| Option | What it does |
|---|---|
| `--dry-run` | Shows the code changes, the files, the commands and the "Do this yourself" list, and changes nothing |
| `--yes`, `-y` | Asks nothing |
| `--local path` | Uses a Larakit checkout on this computer, as [install](install.md) does |
| `--from 0.4.5` | The version the project is on, when it can't be read |
| `--no-build` | Leaves out the build and the doctor, such as in CI or where the project can't build |
| `--lang go`, `--lang rust` | The project's language. Only needed when a directory has both |
