---
title: Resources
description: A resource is one screen for one model, with a table, a form and the rules for who may do what.
---

# Resources

A resource is a screen for one model, such as your blog posts. It gives you:

- an entry in the panel's menu,
- a table of the records, with search, sorting, filters and pages,
- a form to create and change records, if you give it one,
- a view page, a Delete button and actions, if you ask for them,
- rules that decide who may see, create, change and delete, checked on the server for every address.

This page covers the resource itself. The table, its columns and its filters each have a page of their own:
[Tables](tables.md), [Columns](columns.md) and [Filters](filters.md).

## The smallest resource

A resource needs a name, a label and its columns. The name is the screen's address, so `posts` is at
`/admin#/posts`. It may hold lowercase letters, digits and dashes, and must be unique in the panel.

```go
func Posts() *larakit.Resource[models.Post] {
	return larakit.For[models.Post]("posts", "Posts").
		Icon("file").
		Columns(
			larakit.Text("title", "Title").Sortable().Searchable(),
			larakit.Text("user.name", "Author"),
			larakit.Badge("status", "Status"),
		)
}
```

```rust
pub fn posts() -> Resource<Post> {
    Resource::new("posts", "Posts", || Post::query().with(Post::user))
        .icon("file")
        .columns([
            text("title", "Title", |p: &Post| p.title.clone())
                .sortable(Post::title)
                .searchable(Post::title),
            text("user.name", "Author", |p: &Post| p.user.name.clone()),
            badge("status", "Status", |p: &Post| p.status.clone()),
        ])
}
```

In Go, a column's key is the model's column, and `user.name` follows the `User` relationship. Larakit checks every
key against the model when the panel starts and loads the relationships the columns name. In Rust, each column
reads its value with a function, and the query you give `Resource::new` loads the relationships, here with
`.with(Post::user)`.

Without a form, a resource is read-only. [Forms](forms.md) shows how to add one.

## Add it to the panel

A resource does nothing until the panel has it.

```go
// admin/admin.go
return &larakit.Panel{
	Name:    "Admin",
	Path:    "/admin",
	Access:  func(r *web.Request) bool { return auth.Check(r) },
	Screens: []larakit.Screen{Posts(), Users(), Topics()},
}
```

```rust
// src/admin.rs
Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
    .screen(posts())
    .screen(users())
    .screen(topics())
```

The menu lists the screens in this order, with the screens that have no [group](#icon-and-group) first. When the panel starts, it checks every resource and stops with a message
if something is wrong, such as a column that the model doesn't have or a default sort on a column that can't be
sorted. [Configuration](../panel/configuration.md) covers the rest of the panel.

## Icon and group

`Icon` is the screen's picture in the menu, `Group` puts it below a heading. Screens with the same group are listed
together under it, in the order of the panel's screens.

```go
larakit.For[models.Post]("posts", "Posts").Icon("file").Group("Blog")
```

```rust
Resource::new("posts", "Posts", Post::query).icon("file").group("Blog")
```

The icons that come with Larakit include `file`, `users`, `user`, `tag`, `folder`, `book`, `star`, `mail`,
`calendar` and `image`. [Navigation](../panel/navigation.md) covers the menu, its icons and how to add icons of
your own.

## Which records the screen reaches

Every query of the screen starts from one place: the list, the form, actions, bulk actions, global search and the
view page. Narrow it there, and the screen can't reach the other records at all, not even by address.

`Query` (Rust: `.query(...)`) changes the query. It gets the request, so it can depend on who is signed in.

```go
larakit.For[models.Post]("my-posts", "My posts").
	Query(func(ctx context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.WhereEq("user_id", currentUserID(ctx))
	})
```

```rust
Resource::new("my-posts", "My posts", Post::query).query(|request, q| {
    let id = larakit::user_id(request).and_then(|id| id.parse::<i64>().ok());
    q.filter(Post::user_id.eq(id.unwrap_or_default()))
})
```

`currentUserID` stands for your own code, such as reading the signed-in user from the context. In Rust, the
function you give `Resource::new` runs first, and `.query(...)` narrows what it returns.

## Create, update and delete

A resource with a form lets people create and change records. `Deletable` adds a Delete button to every row and a
bulk Delete to the table. Both ask before they delete.

```go
larakit.For[models.Post]("posts", "Posts").
	Form(fill, larakit.TextInput("title", "Title").Required()).
	Deletable()
```

```rust
Resource::new("posts", "Posts", Post::query)
    .form(items![/* ... */], create, update)
    .deletable(Post::delete)
```

In Go, `Deletable` also removes the record's links of [many-to-many fields](selects-and-relations.md) in the same
transaction. In Rust, `deletable` takes the function that deletes one record, such as `Post::delete`, or a function
of your own that also removes its links.

To replace the Delete button with your own, add an action named `delete`. Larakit then adds none. See
[Actions](actions.md).

## Rules

Rules in code decide who may do what. Each one runs on the server, and the UI hides what the server would refuse
anyway. The default for each is "everyone who may enter the panel".

| Go | Rust | Decides |
|---|---|---|
| `AllowView(func(ctx) bool)` | `allow_view(\|request\| bool)` | Who may see the screen at all. Others get no menu entry, and every address of the screen refuses them. |
| `AllowViewRecord(func(ctx, m) bool)` | `allow_view_record(\|request, m\| bool)` | Who may see a record. Other records are left out of the table and are not found when opened. |
| `AllowCreate(func(ctx) bool)` | `allow_create(\|request\| bool)` | Who may create. Others see no New button. |
| `AllowUpdate(func(ctx, m) bool)` | `allow_update(\|request, m\| bool)` | Who may change a record. Others see no Edit button on its row. |
| `AllowDelete(func(ctx, m) bool)` | `allow_delete(\|request, m\| bool)` | Whether a record may be deleted, with `Deletable`. |

```go
larakit.For[models.Post]("posts", "Posts").
	AllowView(func(ctx context.Context) bool { return isEditor(ctx) }).
	AllowCreate(func(ctx context.Context) bool { return isEditor(ctx) }).
	AllowUpdate(func(ctx context.Context, p *models.Post) bool { return p.Status == "draft" }).
	AllowViewRecord(func(ctx context.Context, p *models.Post) bool { return p.Status != "hidden" }).
	Deletable().
	AllowDelete(func(ctx context.Context, p *models.Post) bool { return p.Status == "draft" })
```

```rust
Resource::new("posts", "Posts", Post::query)
    .allow_view(|request| is_editor(request))
    .allow_create(|request| is_editor(request))
    .allow_update(|_, post: &Post| post.status == "draft")
    .allow_view_record(|_, post: &Post| post.status != "hidden")
    .deletable(Post::delete)
    .allow_delete(|_, post: &Post| post.status == "draft")
```

`AllowViewRecord` runs page by page, after the records are read. A page can then show fewer rows than it should,
and the total still counts the hidden ones. To keep records out of counts and pages too, narrow the
[query](#which-records-the-screen-reaches) instead.

Each screen also has named permissions, such as `posts.view`, `posts.update` and `posts.action.delete`, which you can
answer in one place or keep in the database. [Permissions](../permissions.md) explains them.

## The view page

`Viewable` gives every row a View button that shows the record in its form, read only (or in a dedicated [infolist](infolists.md) when configured). People who may change the
record can go on to edit it from there. A viewable resource needs a form or an infolist.

```go
larakit.For[models.Post]("posts", "Posts").
	Form(fill, larakit.TextInput("title", "Title")).
	Viewable()
```

```rust
Resource::new("posts", "Posts", Post::query)
    .form(items![/* ... */], create, update)
    .viewable()
```

The view opens where forms open: in a dialog, in a drawer, or on a page of its own with an address such as
`#/posts/7`. [Themes and layout](../panel/themes-and-layout.md) shows how to choose. [Tables](tables.md#opening-a-record)
explains what a click on a row opens.

## Global search

`GloballySearchable` lets the search box at the top of the panel, with ⌘K or Ctrl+K, find the screen's records.
It searches the columns you marked as searchable. The first of them is the result's title, the others are shown
below it. It shows up to five records of each screen, the newest first.

```go
larakit.For[models.Post]("posts", "Posts").
	GloballySearchable().
	Columns(
		larakit.Text("title", "Title").Searchable(),
		larakit.Text("body", "Body").Searchable().Hidden(),
	)
```

```rust
Resource::new("posts", "Posts", Post::query)
    .globally_searchable()
    .columns([
        text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title),
        text("body", "Body", |p: &Post| p.body.clone())
            .searchable(Post::body)
            .hidden(),
    ])
```

A globally searchable resource needs at least one searchable column. The search keeps to the screen's query and to
`AllowView` and `AllowViewRecord`, so people only find what they may see.

## Columns of your own

A plugin can bring its own kind of column, such as stars for a rating. `Custom` uses it, and `Props` passes it
settings besides the value.

```go
larakit.Custom("stars/stars", "rating", "Rating").Props(map[string]any{"max": 5})
```

```rust
custom("stars/stars", "rating", "Rating", |p: &Post| p.rating.clone())
    .props(serde_json::json!({ "max": 5 }))
```

The first argument is `plugin/name`. The panel refuses to start if no installed plugin has that column.
[Plugins](../plugins.md) shows how to write one.

## Everything on a resource

| Go | Rust | Page |
|---|---|---|
| `For[T](name, label)` | `Resource::new(name, label, query)` | this page |
| `Query` | the `query` of `Resource::new` | this page |
| `Icon`, `Group` | `icon`, `group` | this page |
| `GloballySearchable` | `globally_searchable` | this page |
| `Viewable` | `viewable` | this page |
| `Deletable`, `AllowDelete` | `deletable`, `allow_delete` | this page |
| `AllowView`, `AllowViewRecord`, `AllowCreate`, `AllowUpdate` | `allow_view`, `allow_view_record`, `allow_create`, `allow_update` | this page |
| `Columns` | `columns` | [Columns](columns.md) |
| `DefaultSort`, `PerPage`, `DefaultPerPage`, `Striped`, `Poll`, `Empty` | `default_sort`, `per_page`, `default_per_page`, `striped`, `poll`, `empty` | [Tables](tables.md) |
| `Tabs`, `Groups`, `DefaultGroup`, `Reorderable` | `tabs`, `groups`, `default_group`, `reorderable` | [Tables](tables.md) |
| `Exportable`, `Importable` | `exportable`, `importable` | [Tables](tables.md) |
| `UpdateCell`, `AllowEditCell` | `editable_*`, `allow_edit` (on `Column`) | [Columns](columns.md) |
| `ViewButton`, `EditButton`, `IconActions`, `TextButtons` | `view_button`, `edit_button`, `icon_actions`, `text_buttons` | [Tables](tables.md) |
| `Filters`, `FiltersLayout`, `DeferFilters` | `filters`, `filters_layout`, `defer_filters` | [Filters](filters.md) |
| `Form`, `FormColumns`, `FormWidth` | `form`, `form_with_request`, `form_columns`, `form_width` | [Forms](forms.md) |
| `Infolist`, `WithInfolist`, `InfolistColumns` | `infolist`, `infolist_columns` | [Infolists](infolists.md) |
| `Relations` | `relations` | [Relation managers](relation-managers.md) |
| `NavigationBadge` | `navigation_badge`, `navigation_badge_with_request` | [Navigation](../panel/navigation.md) |
| `Actions`, `BulkActions`, `HeaderActions` | `actions`, `bulk_actions`, `header_actions` | [Actions](actions.md) |

For tables backed by a Go slice or Rust struct rather than a database model, see [Data screens](data-screens.md).
