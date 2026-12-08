---
title: Genel arama
description: Panelin üstündeki, katılan her kaynakta arayan arama kutusu.
---

# Genel arama

Panelin üstündeki, ⌘K ya da Ctrl+K ile açılan arama kutusu, katılan her ekranın kayıtlarını bulur. Bir kaynak,
genel aramaya açık (globally searchable) olarak işaretlendiğinde katılır. Arama, aranabilir olarak işaretlediğiniz
sütunlara bakar: ilki sonucun başlığıdır, diğerleri altında gösterilir. Her ekrandan en yenisi başta olmak üzere en
fazla beş kayıt gösterir; tıklamak kaydı açar.

```go fragment
larakit.For[models.Post]("posts", "Posts").
	GloballySearchable().
	Columns(
		larakit.Text("title", "Title").Searchable(),
		larakit.Text("body", "Body").Searchable().Hidden(),
	)
```

```rust fragment
Resource::new("posts", "Posts", Post::query)
    .globally_searchable()
    .columns([
        text("title", "Title", |p: &Post| p.title.clone()).searchable(Post::title),
        text("body", "Body", |p: &Post| p.body.clone())
            .searchable(Post::body)
            .hidden(),
    ])
```

Genel aramaya açık bir kaynağın en az bir aranabilir sütunu olmalıdır. Arama ekranın sorgusuna ve kurallarına
uyar, böylece kullanıcılar yalnızca görebildiklerini bulur.
