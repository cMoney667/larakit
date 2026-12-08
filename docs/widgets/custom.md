---
title: Your own widget
description: A widget whose body your React component draws, widgets from plugins, and drawing the whole dashboard yourself.
---

# Your own widget

A component of your application can draw one widget, or the whole dashboard.

## A widget drawn by your own component

When none of the kinds fits, send the data you like and draw it with a React component of your app. The command
line writes both files for you:

```bash
npx larakit make widget Revenue
```

<!-- go -->
It writes `admin/revenue.go` and `resources/js/larakit/components/widgets/Revenue.tsx`, and adds `Revenue()` to
`Dashboard` in `admin/admin.go`. Then fill them in. Here the server adds up the paid orders:
<!-- /go -->
<!-- rust -->
It writes `src/admin/revenue.rs` and `resources/js/larakit/components/widgets/Revenue.tsx`, and adds
`mod revenue;` and `revenue::widget()` to `.dashboard([...])` in `src/admin.rs`. Then fill them in. Here the server
adds up the paid orders:
<!-- /rust -->

```go
// admin/revenue.go
package admin

import (
	"context"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// Revenue is drawn by resources/js/larakit/components/widgets/Revenue.tsx, with what its function answers as data.
func Revenue() *larakit.Widget {
	return larakit.ComponentWidget("revenue", "Revenue", "widgets/Revenue", func(ctx context.Context) (map[string]any, error) {
		orders, err := model.Query[models.Order]().WhereEq("status", "paid").Count(ctx)
		if err != nil {
			return nil, err
		}
		cents, err := model.Query[models.Order]().WhereEq("status", "paid").Sum[int64](ctx, "total")
		return map[string]any{"cents": cents, "orders": orders}, err
	}).Poll(time.Minute)
}
```

```rust
// src/admin/revenue.rs
use larakit::{Widget, component_widget};
use serde_json::json;

use crate::models::Order;

/// Drawn by resources/js/larakit/components/widgets/Revenue.tsx, with what its function answers as data.
pub fn widget() -> Widget {
    component_widget("revenue", "Revenue", "widgets/Revenue", || async {
        let paid = || Order::query().filter(Order::status.eq("paid"));
        let orders = paid().count().await?;
        let cents: i64 = paid().sum(Order::total).await?.unwrap_or(0);
        Ok(json!({ "cents": cents, "orders": orders }))
    })
    .poll(60)
}
```

and the component gets that answer as `data`:

```tsx
// resources/js/larakit/components/widgets/Revenue.tsx
import type { ComponentWidgetProps } from '@larakit/react';

/** What the server's function answers. */
type Data = { cents: number; orders: number };

/** The revenue of the paid orders. Larakit draws the card and its title, this draws what is in it. */
export default function Revenue({ data }: ComponentWidgetProps<Data>) {
    const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'EUR' });
    return (
        <div>
            <p className="text-3xl font-semibold tabular-nums">{money.format(data.cents / 100)}</p>
            <p className="muted mt-1 text-sm">from {data.orders} paid orders</p>
        </div>
    );
}
```

The widget is a card like the others, titled "Revenue", with the amount inside. Larakit draws the card, the title,
the links and the filters around your component, the placeholder while it loads and the message when it fails; it
asks again every minute, as the poll says. The widget takes every [option of a widget](overview.md#options-of-every-widget),
such as its width, links, filters and who sees it, and it works on a [page](../configuration/pages.md#widgets) as on the
dashboard.

`ComponentWidgetProps<T>` from `@larakit/react` types what the component gets, with `T` the shape of the data:
`data`, what the function answered for the dates and filters chosen, and `reload()`, which asks the server again. A
widget has no `run`: it shows data, and the buttons that change something belong on a page. To draw a whole page
with your component, see [A page of your own](../configuration/custom-pages.md#a-page-of-your-own).

The name, `widgets/Revenue`, is the file's path in `resources/js/larakit/components` without `.tsx`;
`npx larakit doctor` says when the file is missing. While `laravel dev` runs, Vite updates the card as you change the
component.

<!-- go -->
`ComponentWidget` is the only way to make such a widget: `CustomWidget("component", ...)` is refused when the app
starts, as `CustomWidget` is for a plugin's widgets.
<!-- /go -->
<!-- rust -->
`component_widget` is the only way to make such a widget: `custom_widget("component", ...)` is refused when the app
starts, as `custom_widget` is for a plugin's widgets.
<!-- /rust -->

### Widgets from plugins

A plugin can bring a kind of widget of its own, such as the Stars plugin's average rating. The widget names the
plugin's component, `stars/average`, and sends it data:

```go fragment
larakit.CustomWidget("stars/average", "rating", "Average rating", func(ctx context.Context) (map[string]any, error) {
	return map[string]any{"average": 4.2, "max": 5}, nil
}),
```

```rust fragment
custom_widget("stars/average", "rating", "Average rating", || async {
    Ok(json!({ "average": 4.2, "max": 5 }))
}),
```

See [Plugins](../plugins/using.md).

## Draw the dashboard yourself

Three [layout parts](../styling/layout-parts.md) draw the dashboard, and your own components can take any of them over:

| Part | What it draws | Props type | What it gets |
|---|---|---|---|
| `dashboard` | The grid of widgets | `DashboardProps` | `widgets`, `Widget` |
| `widget` | One widget, around what it shows | `WidgetProps` | `widget`, `children` |
| `stat` | One number of a stats widget | `StatProps` | `stat`, `href?` |

Each also gets `Default`, Larakit's own drawing. This `stat` component puts a red frame around every number whose
color is `danger`, and leaves the others as they are:

```tsx
// resources/js/larakit/components/parts/Stat.tsx
import type { StatProps } from '@larakit/react';

/** A number of a stats widget: a red frame when it is bad news. */
export default function Stat(props: StatProps) {
    if (props.stat.color !== 'danger') return <props.Default {...props} />;
    return (
        <div className="rounded-(--lk-radius) p-2 ring-2 ring-red-500">
            <props.Default {...props} />
        </div>
    );
}
```

`npx larakit ui publish stat` writes the file and gives the part to it in the panel:

```go fragment
Parts: map[string]string{"stat": "parts/Stat"},
```

```rust fragment
.part("stat", "parts/Stat")
```

The date filter and the dashboard's heading stay Larakit's, whoever draws the parts.
