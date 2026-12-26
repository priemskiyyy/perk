# Documentation

Run `pnpm dev:docs` for the documentation site, or read the guides here on GitHub.

## Start here

| Guide                                 | What you will learn                              |
| ------------------------------------- | ------------------------------------------------ |
| [Getting started](getting-started.md) | A working React setup without a provider account |
| [Installation](installation.md)       | Packages, peer versions and requirements         |

## Guide

| Guide                                | What it covers                                                       |
| ------------------------------------ | -------------------------------------------------------------------- |
| [Entitlements](entitlements.md)      | The schema, provider keys, handles and the three access states       |
| [The runtime](runtime.md)            | `start`, `refresh`, `dispose`, the status, the timeout and the clock |
| [Identity](identity.md)              | Switching users, anonymous subjects, supersession and mismatches     |
| [Evidence and rechecks](evidence.md) | What is known about a snapshot, and when Perk reads again by itself  |
| [Errors and recovery](errors.md)     | Every error code, the state it leaves and how to recover             |
| [TypeScript](typescript.md)          | Inference, `Register` and typed native records                       |
| [Diagnostics](diagnostics.md)        | A view of the runtime that is safe to log                            |

## Providers

[Choose a provider](adapters.md), then read the page for yours: [RevenueCat](adapters/revenuecat.md) or [Adapty](adapters/adapty.md).

## Frameworks

- [React](react.md)
- [React Native and Expo](react-native.md)
- [Server](server.md)
- [Purchases on your server](purchases.md)

## Inspect, test and extend

- [Testing](testing.md)
- [Troubleshooting](troubleshooting.md)
- [API reference](api.md)
- [Writing an adapter](writing-an-adapter.md)
- [Writing a shop](writing-a-shop.md)
- [Provider survey](providers.md)
- [Architecture](internals/architecture.md)

## Publishing the site

The site links to the Perk repository. Configure these when you deploy it elsewhere:

| Variable              | Example                               | Purpose                                                         |
| --------------------- | ------------------------------------- | --------------------------------------------------------------- |
| `DOCS_SITE_URL`       | `https://docs.example.com/perk/`      | Public URL, for canonical links, the sitemap and social images  |
| `DOCS_BASE_PATH`      | `/perk/`                              | Asset and route prefix; defaults to the site URL's path, or `/` |
| `DOCS_REPOSITORY_URL` | `https://github.com/owner/repository` | The GitHub and edit links                                       |

```sh
pnpm lint:docs
pnpm build:docs
pnpm verify:docs
```

`build:docs` builds the site into `docs/.vitepress/dist`, and VitePress fails the build on a dead internal link. `verify:docs` then checks every page for a title, one heading, one main landmark, a description, Open Graph tags, working links and anchors, image alt text and `llms.txt`, and with `DOCS_SITE_URL` set, canonical URLs, the social image and the sitemap.
