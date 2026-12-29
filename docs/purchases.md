---
description: "Purchases on your server with perk-server: say once what each plan opens, ask one typed object wherever people paid, hear each change once, and play every purchase on your own machine."
---

# Purchases on your server

[A Perk per request](server.md) reads one authority, for one subject. When people buy at more than one place, such as RevenueCat on the phone and Polar on the web, somebody has to put these together, and that is your server. [`@priemskiyyy/perk-server`](https://github.com/priemskiyyy/perk/tree/main/packages/server) does it: your plans, the shops, and one answer.

It is a preview. It runs on [Relay](https://github.com/priemskiyyy/relay) and [Dock](https://github.com/priemskiyyy/dock). No real shop was ever asked: the adapters run against fakes, and with the real libraries against answers of our own.

## Say what you sell

<!-- examples/server/src/perk.ts -->

```ts
import { createPolar } from "@polar-sh/sdk/2026-10";
import { PerkServer, polar, revenuecat } from "@priemskiyyy/perk-server";
import { postgres } from "@priemskiyyy/perk-server/postgres";

import { env } from "src/env";
import { jobs } from "src/jobs";
import { schema } from "src/schema";

export const perk = new PerkServer({
  schema,
  plans: {
    free: { filters: false, hdExport: false, albums: 3 },
    pro: { filters: true, albums: 50 },
    studio: { includes: ["pro"], hdExport: true, albums: "unlimited" },
  },
  store: postgres({ store: jobs }),
  owners: ["user", "team"],
  adapters: {
    phone: revenuecat({
      apiKey: env.revenuecat.apiKey,
      webhook: { secrets: [env.revenuecat.secret] },
      plans: { pro: "pro", studio: null },
    }),
    web: polar({
      sdk: createPolar({ accessToken: env.polar.accessToken }),
      webhook: { secrets: [env.polar.secret] },
      plans: {
        pro: { benefit: "ben_pro", products: ["pro_month", "pro_year"] },
        studio: { benefit: "ben_studio", products: ["studio_month"] },
      },
    }),
  },
});
```

The `schema` is the one that the app gives to its `Perk`. `free` has to name everything, a plan says what it adds, and every adapter names every plan, with `null` for "not sold there". Leave one out and it does not compile. There are adapters for RevenueCat, Adapty, Stripe, Polar, Paddle, Lemon Squeezy, Dodo Payments, Creem and Chargebee, and [one of your own](writing-a-shop.md) takes about a hundred lines. `jobs` is the store of Relay, over postgres.js, Bun, `pg`, PGlite, Drizzle, Kysely or Prisma, and Perk keeps its table in the same database.

## Ask before you open

<!-- examples/server/src/createApi.ts -->

```ts
    .post(
      "/api/albums",
      signIn,
      need("albums", { used: (context) => countAlbums(context.get("user")) }),
```

`need` comes from the Hono entry. There is one for Effect, and one for every server that speaks `Request` and `Response`, such as Next.js, SvelteKit or Bun. Without either, `perk.for(ada).check("albums", { used: 3 })` gives the same answer, with the plans that would help.

`unknown` is still not `denied`: a shop that never answered makes a 503 and no paywall, and one that is down now takes nothing away.

## Webhooks are only a reason to look

Nothing in a webhook is believed, not even with the right signature. Perk asks the shop how things are, and an older answer never replaces a newer one, so late, double and mixed up webhooks do no harm. One that never comes is made good by a look at everybody each day, and by one around the end of each subscription.

What changed is saved and ordered in one transaction, and your worker hears it once:

<!-- examples/server/src/createWorker.ts -->

```ts
const SUBJECTS: Readonly<Record<Change["kind"], string | null>> = {
  opened: "Welcome",
  trouble: "Your card was declined",
  recovered: "Your card works again",
  closed: "Your plan is over",
  found: null,
};
```

Your worker does the looking, so start it: `createWorker(relay, …).start()`. Without one every webhook gets its 200, and nobody gets in.

`found` is somebody who paid before you installed this. Without it, every old customer would get a welcome letter on the first day.

## Sell nothing twice

<!-- examples/server/src/createCheckout.ts -->

```ts
const mine = perk.for(owner);
const { status } = await mine.owns(plan);
```

`owns` asks every shop at that moment: `no` is "sell it", `yes` is "they have it", `another` is "they pay for another plan, so change that one", `paused` is "one of their own comes back by itself, so let them resume it", and `unknown` is "a shop does not answer, so sell nothing now".

## Try it without a shop

`createTestPerk(perk)` takes your real server into a test, and `attack` plays your story again with every webhook lost, doubled, or sent into an outage:

<!-- examples/server/src/perk.test.ts -->

```ts
await createTestPerk(perk).attack({
  act: async ({ customer }) => {
    const ada = customer("ada");

    await ada.buy("pro", { at: "web" });
    await ada.payment.fail();
    await ada.payment.succeed();
  },
  check: async ({ customer }) => {
    const { access } = await customer("ada").check("filters");

    expect(access).toBe("granted");
  },
});
```

And on your machine, [the `perk` command](https://github.com/priemskiyyy/perk/tree/main/packages/cli) is the customer. Start [the example](https://github.com/priemskiyyy/perk/tree/main/examples/server), open its page, and buy:

```sh
pnpm build
pnpm --filter example-server dev
cd examples/server && pnpm exec perk play ada buy pro --at web
```

The page unlocks while you look at it. `perk why ada` says why somebody is in or out, and `perk check` compares your plans with what your shops really sell. Always run it with `pnpm exec`: on npm, `perk` alone is a package of somebody else.

The [package README](https://github.com/priemskiyyy/perk/tree/main/packages/server#readme) has every option, every answer, what each shop does differently, and [the secret and the events for the webhooks of each](https://github.com/priemskiyyy/perk/tree/main/packages/server#the-webhooks-of-each-shop).
