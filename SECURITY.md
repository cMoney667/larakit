# Security

Please don't report security problems in public issues.

Report them privately on GitHub instead: open
[a security advisory](https://github.com/larakitdev/larakit/security/advisories/new).
You'll hear back within a week. Once a fix is out, the advisory is published with credit to you,
unless you'd rather stay unnamed.

## Supported versions

Larakit is in beta. Only the newest release gets security fixes.

## What to know

- A panel's `Access` decides who may enter. Larakit refuses to start a panel without it.
- Permissions are checked on the server for every address. The UI only hides what the server refuses anyway.
- Plugins run with the application's full rights. Install only plugins you trust.
