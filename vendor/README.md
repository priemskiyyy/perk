# Packed siblings

[Relay](https://github.com/priemskiyyy/relay) and its Dock are not on npm yet, and `@priemskiyyy/perk-server` is built on both. Until they are released, this folder holds them as `pnpm pack` writes them. Only the workspace uses these files, for its types, tests and examples: no package ships them.

```sh
node scripts/refresh-siblings.mjs ../relay
```

packs them again from a clean checkout of Relay, and writes below where they came from. Once both are on npm, replace the `file:` entries in the `package.json` of `packages/server`, `packages/cli` and `examples/server`, and delete this folder.

## Packed

From Relay as it was on 2026-12-25, before its public history begins.

| Package                       | File                             |
| ----------------------------- | -------------------------------- |
| `@priemskiyyy/relay`          | `priemskiyyy-relay.tgz`          |
| `@priemskiyyy/dock`           | `priemskiyyy-dock.tgz`           |
| `@priemskiyyy/relay-postgres` | `priemskiyyy-relay-postgres.tgz` |
