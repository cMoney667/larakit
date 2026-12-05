---
title: Data screens
description: Build read, sort, search, tab, export, and action tables backed by arbitrary Go slices or Rust structs instead of database models.
---

# Data screens

Not every table comes straight from an ORM model—metrics, audit streams, queue jobs, external API results, or computed summaries often live in slices or custom structs. `Data` in Go (`*larakit.DataScreen[Row]`) and `DataResource` in Rust give any struct slice the full Larakit table experience: sorting, searching, pagination, quick-filter tabs, summaries, and CSV export.

## Creating a data screen

### Go

Pass the screen slug, label, and a `load` function returning `([]Row, error)`:

```go
type JobRow struct {
	ID      string `json:"id"`
	Queue   string `json:"queue"`
	Status  string `json:"status"`
	Latency int    `json:"latency"`
}

func Jobs() *larakit.DataScreen[JobRow] {
	return larakit.Data[JobRow]("jobs", "Background Jobs", func(ctx context.Context) ([]JobRow, error) {
		return loadJobs(ctx)
	}).
		Icon("clock").
		Group("Operations").
		Columns(
			larakit.Text("queue", "Queue").Sortable().Searchable(),
			larakit.Badge("status", "Status").Colors(map[string]string{
				"ok": "success", "failed": "danger",
			}),
			larakit.Text("latency", "Latency (ms)").Number(0).Sortable().Summarize(larakit.Avg().Label("Avg ms")),
		).
		Tabs(
			larakit.NewTab[JobRow]("all", "All").Default(),
			larakit.NewTab[JobRow]("failed", "Failed").Color("danger").Filter(func(_ context.Context, r JobRow) bool {
				return r.Status == "failed"
			}),
		).
		Actions(
			action.New("retry", "Retry", func(ctx context.Context, r *JobRow) (string, error) {
				return "Queued " + r.ID + " again.", retryJob(ctx, r.ID)
			}).Icon("refresh"),
		).
		Exportable()
}
```

Add the screen to `Panel.Screens` just like a model resource.

### Rust

Use `DataResource::new(name, label, load)` where `load` is `|| async { ... }` or `|request: &Request| async { ... }`. Use `json_column` (or `.json_columns([...])`) to read fields from any `serde::Serialize` struct without writing closures for every column:

```rust
#[derive(serde::Serialize)]
struct JobRow {
    id: String,
    queue: String,
    status: String,
    latency: u64,
}

pub fn jobs() -> DataResource<JobRow> {
    DataResource::new("jobs", "Background Jobs", || async { load_jobs().await })
        .icon("clock")
        .group("Operations")
        .columns([
            json_column("queue", "Queue").can_sort().can_search(),
            badge("status", "Status", |r: &JobRow| r.status.clone())
                .colors([("ok", "success"), ("failed", "danger")]),
            text("latency", "Latency (ms)", |r: &JobRow| r.latency)
                .number(0)
                .can_sort()
                .summarize([Summary::avg().label("Avg ms")]),
        ])
        .tabs([
            Tab::new("all", "All").default(),
            Tab::new("failed", "Failed")
                .color("danger")
                .filter(|r: &JobRow| r.status == "failed"),
        ])
        .exportable()
}
```

Register it with `.screen(jobs())` on `Panel`.

## Supported options

| Go (`DataScreen`) | Rust (`DataResource`) | What it does |
| --- | --- | --- |
| `Columns(...)` | `columns([...])`, `json_columns([...])` | Sets table columns (`can_sort` / `can_search` in Rust, or `sortable` / `searchable` keys). |
| `Tabs(...)` (with `Tab.Filter(...)`) | `tabs([...])` (with `Tab::filter(...)`) | Quick-filter tabs evaluated in memory with per-tab counts. |
| — | `groups([...])`, `default_group(key, dir)` | In-memory row grouping (Rust). |
| `Exportable()` | `exportable()` | Streaming CSV export honoring search, tabs, and sort. |
| `Key(fn)` | `row_key(fn)` | Custom unique string ID per row (defaults to `id` field or 1-based index). |
| `DefaultSort(key)` | `default_sort(key)` | Initial sort column (`-` prefix for descending). |
| `PerPage(sizes...)`, `DefaultPerPage(n)` | `per_page([...])`, `default_per_page(n)` | Page size options and initial page size. |
| `Striped()`, `IconActions()`, `TextButtons()`, `Empty(...)` | `striped()`, `poll(...)`, `empty(...)` | Table visual options. |
| `Actions(...)`, `HeaderActions(...)` | — | Row and header actions (Go). |
| — | `globally_searchable()` | Include rows in `⌘K` / `Ctrl+K` global search (Rust). |
| `Icon(name)`, `Group(heading)`, `AllowView(fn)` | `icon(name)`, `group(heading)`, `allow_view(fn)` | Menu placement and access check (`{screen}.view`). |
