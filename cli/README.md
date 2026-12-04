# larakit

The command for [Larakit](https://github.com/larakitdev/larakit), admin panels for Laravel Go and Laravel Rust.

```bash
npx larakit install
```

`pnpm dlx larakit install` and `bunx larakit install` work too.

| Command | What it does |
|---|---|
| `larakit install` | Adds a panel to the Laravel Go or Rust project in this directory |
| `larakit roles install`, `larakit roles remove` | Turns roles kept in the database on or off |
| `larakit plugin new <id>` | Starts a plugin for Go and Rust |
| `larakit plugin test` | Checks a plugin, also in a real browser |

Every command asks before it changes files. `larakit --help` lists the options. MIT license.
