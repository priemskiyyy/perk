# Getting help

Start with the [repository README](README.md), [writing an adapter](docs/writing-an-adapter.md) and the adapter README under [packages/adapters](packages/adapters).

For a bug report, include:

- The smallest example that reproduces the issue, ideally over the mock adapter from `@priemskiyyy/perk/mock`.
- Perk, adapter, provider SDK, React and runtime versions, and the platform: iOS, Android, web or Node.
- `perk.status.get()` when it happens, with the `code` and `cause` of any `PerkError`, and its `evidence`.
- The sequence of `start`, `identity`, `refresh` and `dispose` calls, and whether the application also changes the provider's user through its SDK.

Use [GitHub issues](https://github.com/priemskiyyy/perk/issues) for reproducible bugs and feature requests. Remove API keys, App User IDs, profile ids and personal data from examples and logs.

If access looks wrong, check first whether the provider's own SDK returns the same decision without Perk. Perk publishes the provider's decision; entitlement configuration, purchases and receipt validation are the provider's.

See [CONTRIBUTING.md](CONTRIBUTING.md) to run the test suites or propose a change.
