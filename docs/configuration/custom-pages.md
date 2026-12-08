---
title: Pages of your own
description: A page whose body your React component draws, with data and calls from your server code, and a plugin's page.
---

# Pages of your own

## A page of your own

When widgets, buttons and a form are not what the page needs, a React component of your application draws the
page's body. Your server code names the component, loads the data it shows, and lists the calls it may run. Larakit
still draws everything around it.

Start with the command line, which writes both files:

```bash
npx larakit make page Packing
```

<!-- go -->
It writes `admin/packing.go` and `resources/js/larakit/components/pages/Packing.tsx`, and adds `Packing()` to
`Pages` in `admin/admin.go`. Then fill them in. Here is a page that lists the paid orders that wait to be shipped,
with a Ship button on each, shown in one file with its panel:
<!-- /go -->
<!-- rust -->
It writes `src/admin/packing.rs` and `resources/js/larakit/components/pages/Packing.tsx`, and adds `mod packing;`
and `.page(packing::page())` to `src/admin.rs`. Then fill them in. Here is a page that lists the paid orders that
wait to be shipped, with a Ship button on each, shown in one file with its panel:
<!-- /rust -->

```go
// admin/admin.go
package admin

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name:   "Shop",
		Path:   "/admin",
		Access: func(r *web.Request) bool { return auth.Check(r) },
		Pages:  []*larakit.Page{Packing()},
	}
}

// Ship is what the component sends with run("ship", { number }).
type Ship struct {
	Number string `json:"number"`
}

func (s *Ship) Rules() validation.Rules {
	return validation.For(s, rule.Field(&s.Number, rule.Required))
}

// Packing is drawn by resources/js/larakit/components/pages/Packing.tsx.
func Packing() *larakit.Page {
	return larakit.NewPage("packing", "Packing").
		Icon("package").
		Description("Paid orders that wait to be shipped.").
		Component("pages/Packing").
		Load(func(ctx context.Context) (map[string]any, error) {
			orders, err := model.Query[models.Order]().
				WhereEq("status", "paid").
				Oldest("placed_at").
				Limit(20).
				Get(ctx)
			if err != nil {
				return nil, err
			}
			list := make([]map[string]any, 0, len(orders))
			for _, o := range orders {
				list = append(list, map[string]any{"number": o.Number, "total": o.Total})
			}
			return map[string]any{"orders": list}, nil
		}).
		Calls(larakit.Call("ship", "Ship", func(ctx context.Context, in Ship) (string, error) {
			// Mark the order as shipped where you keep your orders.
			return "Order " + in.Number + " is shipped.", nil
		}))
}
```

```rust
// src/admin.rs
use larakit::action::Action;
use larakit::{Page, Panel};
use serde_json::json;

use crate::models::Order;

pub fn panel() -> Panel {
    Panel::new("Shop", "/admin", |request| larakit::user_id(request).is_some()).page(packing())
}

/// What the component sends with run("ship", { number }).
#[laravel::input]
#[validate(anyone)]
pub struct Ship {
    #[validate(required)]
    pub number: String,
}

/// Drawn by resources/js/larakit/components/pages/Packing.tsx.
pub fn packing() -> Page {
    Page::new("packing", "Packing")
        .icon("package")
        .description("Paid orders that wait to be shipped.")
        .component("pages/Packing")
        .load(|| async {
            let orders = Order::query()
                .filter(Order::status.eq("paid"))
                .order_by(Order::placed_at.asc())
                .limit(20)
                .get()
                .await?;
            let list: Vec<_> = orders
                .into_iter()
                .map(|o| json!({ "number": o.number, "total": o.total }))
                .collect();
            Ok(json!({ "orders": list }))
        })
        .calls([Action::call("ship", "Ship", |input: Ship| async move {
            // Mark the order as shipped where you keep your orders.
            Ok(format!("Order {} is shipped.", input.number))
        })])
}
```

The component gets what the load function answered as `data`, and `run`, which runs a call on the server:

```tsx
// resources/js/larakit/components/pages/Packing.tsx
import { useState } from 'react';
import type { PageProps } from '@larakit/react';

/** What the server's load function answers. */
type Data = { orders: { number: string; total: number }[] };

/** The packing list. Larakit draws the menu and the heading, this draws the rest. */
export default function Packing({ data, run }: PageProps<Data>) {
    const [busy, setBusy] = useState<string | null>(null);
    const ship = async (number: string) => {
        setBusy(number);
        await run('ship', { number });
        setBusy(null);
    };
    if (data.orders.length === 0) {
        return <p className="muted">Nothing to ship.</p>;
    }
    return (
        <ul className="surface divide-y rounded-(--lk-radius) border">
            {data.orders.map((order) => (
                <li key={order.number} className="flex items-center justify-between p-4">
                    <span>
                        {order.number} <span className="muted">{(order.total / 100).toFixed(2)}</span>
                    </span>
                    <button type="button" className="btn" disabled={busy === order.number} onClick={() => ship(order.number)}>
                        Ship
                    </button>
                </li>
            ))}
        </ul>
    );
}
```

Open `/admin/packing`, or "Packing" in the menu. The page has the heading "Packing", the line "Paid orders that wait
to be shipped.", and below it your list. A click on Ship sends the order's number to the server; the message "Order
… is shipped." appears, and the list loads again.

The name, `pages/Packing`, is the file's path in `resources/js/larakit/components` without `.tsx`. When the file is
missing, the page shows a red box that names it, and `npx larakit doctor` says so too. While `laravel dev` runs, Vite
updates the page as you change the component.

### What Larakit draws

Larakit draws the menu, the breadcrumb, the heading, the line of text and the buttons next to the heading
(<!-- go -->`.Actions(...)`<!-- /go --><!-- rust -->`.actions([...])`<!-- /rust -->), as on any page. It checks who
may open the page, shows a placeholder while the page loads and a message when it fails. The data comes with the page, so
the server draws your component too when the panel renders on the server. Your component draws everything below the
heading. A page with a component has no widgets or form: draw them in the component instead.

### The data and the calls

<!-- go -->
`Load` runs each time the page opens and answers a map, which the component gets as `data`. `Calls` lists what the
component may run that is not a button next to the heading. `larakit.Call(name, label, run)` makes one: `run` gets
what the component sent, decoded into the type of its input and checked by the input's rules, and answers with the
message shown to the visitor. A call that needs nothing from the component can be any `HeaderAction`.
<!-- /go -->
<!-- rust -->
`.load(...)` runs each time the page opens and answers a JSON object, which the component gets as `data`.
`.load_with_request(...)` is the same, with the request, such as to read the active tenant. `.calls([...])` lists
what the component may run that is not a button next to the heading. `Action::call(name, label, run)` makes one:
`run` gets what the component sent, decoded into the input and checked by its rules, and answers with the message
shown to the visitor. `Action::call_with_request` gets the request too. A call that needs nothing from the component
can be any `Action::new(name, label, |_: ()| async { ... })`.
<!-- /rust -->

The component can run the page's buttons the same way: buttons and calls share one list of names, so a button and
a call can't have the same name. Each call has the permission `page.{page}.action.{name}`, like a button, here
`page.packing.action.ship`, and the page's own rule applies to it too. While someone previews a role, a call doesn't
run.

### The component's props

`PageProps<T>` from `@larakit/react` types what the component gets, with `T` the shape of the data:

| Prop | What it is |
|---|---|
| `data` | What the load function answered |
| `run(name, payload?)` | Runs a call or a button of the page with `payload` as what it gets. It shows the message, or the error in red, and then loads `data` again |
| `reload()` | Loads `data` again |
| `href(path?)` | The page's address |
| `path` | Empty on a page of the panel |

`run` never throws. It answers `{ ok: true, message }` when the call ran, and `{ ok: false, status, message, errors }`
when it didn't: `status` is 403 when the visitor may not run it and 422 when the payload broke the input's rules, with
the messages by field in `errors`. `run` asks nothing first; if a call needs a confirmation, ask in your component.

### Checked when the app starts

The panel checks the page when the app starts and stops with a message when something is wrong:

- The component's name is a path in `resources/js/larakit/components`, such as `pages/Packing`. A name that leaves
  the folder, such as `../Packing`, is refused.
- A page with a component can't have widgets or a form.
- A page without a component can't load data or have calls.
- A button and a call can't share a name.
- A [page of a record](../resources/pages.md#pages-of-a-record) can't have a component.

## A plugin's page

A [plugin](../plugins/using.md) can bring pages of its own, drawn by the plugin's components. They come in the menu after
the pages of the panel, live at the panel's path, the plugin's id and the page's name, such as
`/admin/reports/posts`, and have the permission `page.{plugin}/{page}`, such as `page.reports/posts`. The plugin's
component gets the same props as [a page of your own](#the-components-props).
[Plugins](../plugins/server-part.md#pages) explains how a plugin adds one.
