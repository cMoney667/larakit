---
title: larakit roles
description: Keep roles and permissions in the database, or go back to permissions in code.
---

# larakit roles

## roles install

```bash
npx larakit roles install [--super id,id] [--lang go|rust] [--yes] [--migrate | --no-migrate]
```

Turns roles on in a panel that `larakit install` made, with the [Roles screen](../users/roles.md#the-roles-screen)
that manages them. It writes the roles setting between the `// larakit:roles` and `// larakit:roles end` lines of the
panel file, and turns the screen on:

<!-- go -->
```go fragment
p := &larakit.Panel{
	// ...
	// larakit:roles
	// Roles keep who may do what in the database. Super admins may do everything, by their user id.
	Roles: &larakit.Roles{User: auth.ID, SuperAdmins: []string{"1"}},
	// larakit:roles end
}
// The Roles screen manages the roles and what each may do, from the menu.
return p.RolesScreen()
```

The panel is kept in `p` so that the screen can go on it: `return &larakit.Panel{...}` becomes `p := &larakit.Panel{...}`.
<!-- /go -->
<!-- rust -->
```rust fragment
// larakit:roles
// Roles keep who may do what in the database. Super admins may do everything, by their user id.
.roles(larakit::Roles::logged_in().super_admins(["1"]))
// The Roles screen manages the roles and what each may do, from the menu.
.roles_screen()
// larakit:roles end
```
<!-- /rust -->

| Option | What it does |
|---|---|
| `--super id,id` | The user ids of the super admins. Without it, the command asks |
| `--lang go`, `--lang rust` | The project's language, when a directory has both |
| `--yes`, `-y` | Changes the file without asking |
| `--no-migrate` | Doesn't run the migrations; you run them yourself |
| `--migrate` | Runs the migrations when `APP_ENV` is `production` too, where it asks otherwise |

A user id is letters, digits and `@ . _ + -`. Without a super admin, the command warns: nobody has a role yet, so
the panel is empty for everyone. When the panel file has no `larakit:roles` lines, the command prints the setting so
you can add it yourself. When roles and the screen are on already, nothing changes; when roles are on without the
screen, as an older `larakit` left them, it turns only the screen on. "Roles" is then in the menu, at `/admin/roles`.

Then it runs the migrations, which make the tables of the roles
(<!-- go -->`go run . migrate`<!-- /go --><!-- rust -->`cargo run -- migrate`<!-- /rust -->). With `--no-migrate`,
when the database doesn't answer, or when `APP_ENV` is `production` and nobody answers its question, it leaves them to
you and says so: until they run, the Roles screen answers with an error. [Permissions](../users/permissions.md)
explains roles.

## roles remove

```bash
npx larakit roles remove [--lang go|rust] [--yes]
```

Turns roles off again by emptying the lines between `// larakit:roles` and `// larakit:roles end`, and takes the
Roles screen that `roles install` turned on away with them. The tables
`larakit_roles`, `larakit_role_permissions` and `larakit_role_users` stay, with their rows; drop them yourself if you
want them gone.

To change the super admins, run `roles remove` and then `roles install --super ...`, or edit the setting in the file.
