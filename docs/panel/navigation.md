---
title: Navigation
description: How the menu is built, and how to group, order and give icons to its entries.
---

# Navigation

The menu lists the dashboard, every screen and every custom page that the visitor may open. You decide its order,
its groups and its icons in code. A screen the visitor may not see is left out of the menu, and its addresses find
nothing.

```go
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").Icon("file").Group("Blog")
}
```

```rust
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", Post::query)
        .icon("file")
        .group("Blog")
}
```

## Order

The menu follows this order:

1. "Dashboard", with the `home` icon, when the panel has [widgets](../dashboards.md). Without widgets there is no
   dashboard, and the panel opens on the first screen.
2. The screens, in the order of `Screens` in Go, or of the `.screen(...)` calls in Rust.
3. The screens of [plugins](../plugins.md), in the order of the plugins.
4. The pages of the panel, in the order of `Pages` in Go, or of the `.page(...)` calls in Rust.
5. The pages of plugins. See [Custom pages](pages.md).

To change the order, change the order of the screens and pages. There is no separate number for it.

## Groups

`Group` puts a screen below a heading in the menu. Screens with the same heading are shown together.

```go
Screens: []larakit.Screen{
	Posts().Group("Blog"),
	Topics().Group("Blog"),
	Users().Group("Team"),
},
```

```rust
Panel::new("Blog", "/admin", |request| larakit::user_id(request).is_some())
    .screen(posts().group("Blog"))
    .screen(topics().group("Blog"))
    .screen(users().group("Team"))
```

Entries without a group come first, with the dashboard. Then come the groups, in the order in which their first entry
appears. A [custom page](pages.md) takes a group the same way, with `Group` in Go and `.group(...)` in Rust, so it can
sit under the same heading as your screens.

### Groups that fold away

With the `collapsible` layout, a click on a group's heading folds the group away. The browser remembers it for the
next visit.

```go
Layout: larakit.Layout{Groups: "collapsible"},
```

```rust
.layout(Layout {
    groups: "collapsible".into(),
    ..Default::default()
})
```

The default is `fixed`: every group stays open. The narrow menu and the menu on top always show every group.

## Icons

`Icon` gives a screen its picture in the menu. Icons are also used by [actions](../resources/actions.md),
[links](configuration.md#links), notifications, dashboard stats and custom pages. An icon name that is neither
built in nor added by you stops the application, so a typo can't reach the browser.

### Built-in icons

| | | | | |
|---|---|---|---|---|
| `archive` | `arrow-left` | `arrow-right` | `bell` | `book` |
| `briefcase` | `calendar` | `cart` | `chart` | `check` |
| `clock` | `code` | `copy` | `credit-card` | `database` |
| `download` | `edit` | `eye` | `file` | `filter` |
| `flag` | `folder` | `gear` | `globe` | `heart` |
| `help` | `home` | `image` | `inbox` | `key` |
| `link` | `list` | `lock` | `logout` | `mail` |
| `map-pin` | `message` | `moon` | `package` | `phone` |
| `plus` | `refresh` | `search` | `send` | `shield` |
| `star` | `sun` | `tag` | `trash` | `truck` |
| `upload` | `user` | `users` | `warning` | `x` |

The list is part of the protocol, so it is the same in both languages: `larakit.Icons` in Go and `larakit::ICONS` in
Rust.

### Icons of your own

Add an icon with a name and the path of an SVG line drawing, 24 by 24, the `d` of a `<path>`. Larakit draws it with
the same stroke as its own icons.

```go
Icons: map[string]string{
	"pen": "M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z",
},
```

```rust
.icon("pen", "M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z")
```

The name is lowercase letters, digits and dashes. The path may hold only letters, digits, spaces, commas, dots and
dashes, so it can't carry anything but a drawing. Use the new name anywhere an icon goes: `Icon("pen")`.

## Badges

A screen can show a number next to its name in the menu, such as the orders that wait to be shipped:

```go
larakit.For[models.Order]("orders", "Orders").
	NavigationBadge(func(ctx context.Context) (int, error) {
		return model.Query[models.Order]().WhereEq("status", "pending").Count(ctx)
	})
```

```rust
Resource::new("orders", "Orders", Order::query).navigation_badge(|| async {
    Order::query()
        .filter(Order::status.eq("pending"))
        .count()
        .await
})
```

In Rust, use `.navigation_badge_with_request(|request| async move { ... })` when the badge count depends on the signed-in user or active tenant.

The menu reads the numbers when the panel opens, on every new page, and after every change made in the panel. A 0 shows
nothing, and a visitor who may not see the screen gets no number. The function runs for every screen with a badge each
time, so keep it to one count the database can answer from an index. See [Large tables](../performance.md).

A [badge column](../resources/columns.md) is a different thing: it shows a value in the table as a colored label.

## Side or top

The menu is at the side by default. With `Nav: "top"` it is a row at the top of the page. The top menu shows the
entries without group headings.

```go
Layout: larakit.Layout{Nav: "top"},
```

```rust
.layout(Layout {
    nav: "top".into(),
    ..Default::default()
})
```

The side menu has a button that narrows it to icons, which the browser remembers. An entry without an icon shows its
first letter there, so give every screen an icon if people use the narrow menu. On a small screen the menu is behind a
button, and opens over the page.

[Themes and layout](themes-and-layout.md#layout) has the other layout settings, such as turning the topbar off.
See [Topbar & Render Hooks](hooks.md) for styled topbar `Links`, server-backed `TopbarActions`, and the 22 render
hook slots (including `sidebar.header`, `sidebar.nav.start`, `sidebar.nav.end`, and `sidebar.footer`), or a
[plugin](../plugins.md) to replace the whole menu with one of its own.
