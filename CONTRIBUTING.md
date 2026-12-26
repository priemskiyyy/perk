# Contributing

Use Node 22.18 or newer and the pnpm version in `package.json`. Run `pnpm install --frozen-lockfile`, then `pnpm check` before submitting a change. `pnpm check:release` adds the documentation, the packed consumer, the release metadata and the example applications, and is what a release must pass. `pnpm check:clean` runs both in fresh clones of your last commit, with the oldest and the newest Node and React of `packages.test.yml`, so you do not need to wait for GitHub.

## Layout

- `packages/core`: the runtime, published as `@priemskiyyy/perk` with the `./mock` and `./testing` subpaths.
- `packages/react`: the React and React Native binding. It wraps Perk's observables in `useSyncExternalStore` and holds no entitlement logic.
- `packages/adapters/*`: one package per provider SDK API, published as `@priemskiyyy/perk-<name>`.
- `docs/`: the adapter contract, the provider survey, and `docs/internals/architecture.md`, which names the test that guards each invariant.
- `scripts/`: the release gates. Each has been probed with a deliberately broken input, so keep that habit when changing one.

Runtime owners live in `utils/`, shared helpers in `utils/common/`, constants in `utils/constants/`, and contracts in `types/`, one type per file. Internal contracts belong in each folder's `internal/` directory. The mock adapter lives in `mock/` and the conformance suite in `testing/`. Package roots export the supported API explicitly, one export per file, and no other file is a barrel. An adapter keeps its factory, and the helpers only the factory calls, in `src/<name>.ts`, its structural SDK types in `src/types/`, and the provider's names and lookup tables in `src/utils/constants/`.

## Code

Prefer descriptive names, early returns, `type` over `interface`, and exhaustive dispatch closed by `assertUnreachable`. Name a helper for what it returns, such as `getAdapterSnapshot`, name handlers `handle*`, and inline a one-line helper with one caller. Group related properties rather than prefixing them. No `enum`, `switch`, `any`, `as` casts or `as const`, non-null `!`, the `void` operator, or the logical assignment operators. Code carries no comments: if a line needs one, rename or restructure it. Public exports carry JSDoc with an example, because the declarations are the reference users read.

Trust typed configuration and typed adapter output. Encode what must hold in the types and the adapter contract, check at runtime only what a type cannot express, and put the rest in the conformance suite. Copy and freeze what the core accepts.

`perk.dispose()` is synchronous and idempotent. Every provider call has a deadline. A failure becomes a status and a rejected promise, never a denial.

## Tests

`pnpm test:unit` runs one vitest project per package, each with a `src` alias onto its own source. Tests sit beside their sources and are named after the invariant they guard. A new test is watched failing once before it is trusted. Interleavings are staged with the mock's manual reads and switches, not by sleeping; fake timers are for deadlines and rechecks.

Adapter tests import the core by its package name, so run `pnpm build` first.

`pnpm test:mutation` plants the mistakes of `scripts/mutants/` one at a time, and a test has to notice each of them. A mistake is planted in what Vitest loads, never in a file, so nothing has to be put back. All of them take about ten minutes on four cores; `pnpm test:mutation creem` takes only those with that text in their file or their description. Whoever fixes a bug or adds a rule that is easy to break adds the mistake to the list. When you change a line that a mistake stands in, the command says so, and you move it along.

## Adapters

[Writing an adapter](docs/writing-an-adapter.md) is the contract. For a first-party adapter:

- Install the provider SDK as an exact-pinned root devDependency, never a dependency of the adapter, and declare it as an optional peer.
- Read the SDK's declarations and source for every call you make. Each quirk becomes a mapping rule, a README line, or a test.
- Type the SDK structurally in `src/types/<Name>Like.ts`, and assign the real SDK to it in `src/<name>.contracts.ts`, which is typechecked and never imported.
- Test against an in-process fake in `src/fake<Name>.fixture.ts` that keeps the real SDK's inconvenient behavior, run `testEntitlementAdapter` in `src/conformance.test.ts`, and prove through a real `Perk` that no purchase API is called.
- Where the real SDK runs without a device, let it ask in `src/<name>.library.test.ts`, with `fetch` stubbed: a second page, somebody who is not there, and an outage. Types say nothing about how it pages or what it throws, and a fake only repeats what you believe.
- Add a `## <package> <version> - Unreleased` entry to `CHANGELOG.md`, a row to `docs/providers.md`, and the package to the root README and to `scripts/verify-packages.mjs`.

## Documentation

A README states what a package maps and what its tests ran against. Say plainly what was not verified. No em dashes and no generated-by footers anywhere in the repository, including commit messages and changelog entries.
