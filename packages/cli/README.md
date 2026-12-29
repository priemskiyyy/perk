# @priemskiyyy/perk-cli

The `perk` command for [`@priemskiyyy/perk-server`](../server): why somebody is in or out, what your shops really sell, a gift for a tester, and a purchase that happens only on your machine.

```
$ perk why ada team:darkroom
studio is open: a free trial (web), renews on 2027-01-07

filters   yes, by studio
hdExport  yes, by studio
albums    unlimited, by studio
```

Version 0.1.0 is a preview. APIs may change before 1.0.

## Installation

```sh
pnpm add -D @priemskiyyy/perk-cli
pnpm exec perk
```

It needs Node 22.18, or 24.11, or Bun, because it reads your TypeScript without a build.

> **Never run `npx perk` or `pnpm dlx perk`.** On npm, `perk` alone is a package of somebody else, and these two would download and run it. `pnpm exec perk` and `npx --no-install perk` run only what you installed.

It works on `@priemskiyyy/perk-server`, which needs Relay and Dock. [What to install](../server#installation) is in its README.

## The config

Beside your `package.json`, a `perk.config.ts` exports your server:

<!-- examples/server/perk.config.ts -->

```ts
export { perk, playground } from "src/playground";
```

| Export       | What for                                                                                                                         |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `perk`       | Your `PerkServer`. Every command needs it.                                                                                       |
| `playground` | What `createPlayground()` gave you, for `perk play`.                                                                             |
| `jobs`       | `relay.jobs.perk`. With it, `changed` hears at once of a gift and of what `perk look` found. Without it, at the next daily look. |

A second file is for the real shops, and `--config` takes it:

<!-- examples/server/perk.production.ts -->

```ts
import { relay } from "src/relay";

export { perk } from "src/perk";

export const { perk: jobs } = relay.jobs;
```

```sh
pnpm exec perk check --config perk.production.ts
```

The paths of your `tsconfig.json` work, and so do imports without an ending. If your app needs more than Node to run, such as `tsx`, say so: `NODE_OPTIONS="--import tsx" pnpm exec perk`.

## Commands

An owner is `ada` for your first type of owner, and `team:darkroom` for every other one. `user:ada` could be both the user `ada` and one whose id is `user:ada`, so `perk` asks which one you mean.

| Command                                | What it does                                                                             | Changes something?                            |
| -------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------- |
| `perk why ada team:darkroom`           | Why Ada is in or out, with what the team lends                                           | nothing of yours                              |
| `perk look ada`                        | Asks every shop about Ada now                                                            | saves what they say                           |
| `perk gift ada pro --until 2027-01-31` | Opens a plan that nobody pays for. `--for-ever` has no end, and `--revoke` takes it back | yes, in the table of the config that you name |
| `perk check`                           | Compares your plans with what your shops really sell                                     | no, it only reads                             |
| `perk play ada buy pro --at web`       | Lets something happen at a shop of your [playground](../server#a-playground)             | the file and the `store` of the playground    |

`perk why` asks the shops only about somebody whom your server does not know yet, and saves nothing. RevenueCat makes a customer of every id that it is asked about, also of a typing mistake.

Each takes `--json`, for a program. It ends with `0` when all is fine, with `1` when there is something to look at, and with `2` when it could not run.

### `perk check`

It finds what no type can:

- a product that is not there any more, or that is archived,
- one that is paid once and that you take for a subscription, or the other way around,
- at Polar, one that does not give its benefit, one that gives it and that you forgot, and a grace period that is off.

Put it into the pipeline that deploys. RevenueCat and Adapty have no question that could tell without making a customer, and it says so.

### `perk play`

Your server gets a webhook with a right signature, asks the shop of the playground, and tells the open app. No real shop is asked.

```sh
pnpm exec perk play ada buy pro --at web --trial 7d
pnpm exec perk play ada payment.fail
pnpm exec perk play ada subscription.cancel
pnpm exec perk play ada subscription.switchTo studio
pnpm exec perk play ada payment.refund --at web --of studio
```

| What can happen                                                       | And                                                                      |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `buy <plan>`                                                          | `--at`, `--every 30d`, `--for-ever`, `--trial`, `--family`, `--test`     |
| `payment.fail`, `payment.giveUp`, `payment.succeed`, `payment.refund` | the card is declined, the shop gives up, it works again, it is paid back |
| `subscription.cancel`, `.uncancel`, `.pause`, `.resume`               | what they do at the shop                                                 |
| `subscription.switchTo <plan>`                                        | another plan                                                             |
| `subscription.transferTo <owner>`                                     | the purchase moves to somebody else                                      |

Somebody who bought more than one thing needs `--at` for the shop, `--of` for the plan, or both.

These are the words of [`createTestPerk`](../server#testing), so a story that you played becomes a test by writing it down.

## Tests

Every command runs against a real `PerkServer` in memory. In [the example](../../examples/server), the built command runs as a process of its own against a running server, while Chromium watches the page unlock.

## License

MIT
