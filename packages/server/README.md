# @priemskiyyy/perk-server

Who may use what, wherever they paid. People buy at RevenueCat or Adapty on the phone, and at Stripe, Polar, Paddle, Lemon Squeezy, Dodo Payments, Creem or Chargebee on the web. Your server says once what each plan opens, and asks one object: `perk.for(ada).check("filters")`. The [Perk](../core) of your app reads the same answer.

- **`unknown` is no "no".** A shop that is down never makes a "no" of what somebody has, so nobody sees a paywall because of an outage.
- **A webhook is only a reason to look.** Perk asks the shop how things are, so webhooks that come late, twice or in the wrong order do no harm. One that never comes is made good by the daily look.
- **Forgetting does not compile.** A `free` that leaves something out, a shop that does not know a plan, a limit that nobody counts: TypeScript stops each of them.
- **You hear each change once**, so nobody gets two welcome letters.
- **You can try it all without an account anywhere.** A [playground](#a-playground) and a [test server](#testing) speak like the real shops.

Version 0.1.0 is a preview. APIs may change before 1.0. See [what was not checked](#what-was-not-checked) before you rely on it.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-server @priemskiyyy/relay @priemskiyyy/relay-postgres @priemskiyyy/dock
```

It runs on [Relay](https://github.com/priemskiyyy/relay), which keeps the jobs, with `relay-postgres` in your PostgreSQL, and on its Dock, which checks the webhooks. **Neither is on npm yet**, so this package cannot be installed from there today. Inside this repository, the workspace uses [packed files](../../vendor) of both.

Then the client of your shop: `stripe`, `@polar-sh/sdk` 1.x, `@paddle/paddle-node-sdk`, `dodopayments`, `creem` or `chargebee`. RevenueCat, Adapty and Lemon Squeezy need none. `hono` 4 or 5 and `effect` 4.2 are only for the entries of these names, and so are the clients of your [database](#the-table).

## Say what you sell

One schema, for the app and the server:

<!-- examples/server/src/schema.ts -->

```ts
import { entitlement, limit } from "@priemskiyyy/perk";

export const schema = {
  filters: entitlement(),
  hdExport: entitlement(),
  albums: limit(),
};
```

And one object for everything else:

<!-- examples/server/src/perk.ts -->

```ts
import { createPolar } from "@polar-sh/sdk/2026-10";
import { PerkServer, polar, revenuecat } from "@priemskiyyy/perk-server";
import { postgres } from "@priemskiyyy/perk-server/postgres";

import { env } from "src/env";
import { schema } from "src/schema";
import { sql } from "src/sql";

export const perk = new PerkServer({
  schema,
  plans: {
    free: { filters: false, hdExport: false, albums: 3 },
    pro: { filters: true, albums: 50 },
    studio: { includes: ["pro"], hdExport: true, albums: "unlimited" },
  },
  store: postgres({ sql }),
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

`free` is for everybody, and has to name everything. A plan says only what it adds, and `includes` takes another plan with it. Each adapter names every plan, and `null` is "not sold there". `phone` and `web` are names of yours.

Changed your mind about a plan? Deploy it. The table keeps what the shops said, and not what it opens, so there is nothing to migrate.

| Option          | Default         | What it does                                                                                                     |
| --------------- | --------------- | ---------------------------------------------------------------------------------------------------------------- |
| `schema`        | required        | What there is to use. The app has the same one.                                                                  |
| `plans`         | required        | What each plan opens.                                                                                            |
| `store`         | required        | One of the [stores](#the-table), `memory()` for a try, or your own.                                              |
| `adapters`      | required        | The shops, by names of yours.                                                                                    |
| `owners`        | `["user"]`      | Who can have a plan. The first is the usual one.                                                                 |
| `lateRenewal`   | `"1d"`          | How long somebody stays in when a renewal is late, or nobody can ask about it.                                   |
| `testPurchases` | `"open"`        | Whether test money opens a plan. Apple's reviewers pay with it, so it does. Use `"ignore"` where that is a risk. |
| `onTrouble`     | `console.error` | Hears of a shop that did not answer for about an hour.                                                           |
| `now`           | `Date.now`      | The clock.                                                                                                       |

## Ask

`perk.for()` takes the person first, and then whoever lends them a plan, such as their team. The best of all counts. Whom you count for a limit is up to you. With the albums of this person as `used`, a team that has `studio` gives everybody in it a number of their own. With the albums of the whole team, they share one.

| Question                       | What it answers                                                                                      |
| ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `check("filters")`             | `granted`, `denied` with the `plans` that would help, or `unknown`                                   |
| `check("albums", { used: 3 })` | The same, and whether one more fits: `limit`, `used`, `left`                                         |
| `state()`                      | Everything at once: `features`, `plans`, what it `was`, and the shops that are `missing`             |
| `refresh()`                    | `state()` after every shop was asked again, for the moment after a checkout                          |
| `owns("studio")`               | Before a checkout: `no`, `yes`, `another`, `paused` or `unknown`                                     |
| `manage()`                     | The page of the shop where the first one manages a plan of their own, or `null`                      |
| `gift.give("pro", { until })`  | Opens a plan that nobody pays for. `until: null` is for ever, and `gift.revoke("pro")` takes it back |
| `explain()`                    | Why, in words                                                                                        |
| `forget()`                     | Removes what is kept, for when they delete their account. See [below](#forget)                       |
| `snapshot()`                   | What the Perk of the app reads. The [routes](#hono) do it for you                                    |

Every answer says why. `from` is the plan that opens it, where it was bought, when it ends, and whether the card is in trouble.

Ask `owns` before a checkout, so nobody pays twice:

<!-- examples/server/src/createCheckout.ts -->

```ts
const mine = perk.for(owner);
const { status } = await mine.owns(plan);
```

And name what happens for each answer:

<!-- examples/server/src/createCheckout.ts -->

```ts
const answers: Readonly<
  Record<Owns["status"], () => Checkout | Promise<Checkout>>
> = { no: pay, unknown: wait, yes: manage, another: manage, paused: manage };

return answers[status]();
```

`yes` is "they have it", `another` is "they pay for another plan, so change that one there", `paused` is "one of their own comes back by itself on a day that is known, so let them resume it", and `unknown` is "a shop does not answer, so sell nothing now". It asks every shop at that moment. Of one that does not answer, what it said last still counts, and a `no` becomes `unknown`. A subscription that the shop locked over a declined card counts as `no`: nobody knows whether it ever comes back.

A plan of the team is managed by the team: `perk.for(team).manage()`, for whoever may do that in your app.

After the checkout, `refresh()` asks once more. If a shop is down at that moment, a "no" that it could change is `unknown` in this answer, so say "one moment" and not "please pay". What was open stays open, and an amount stays what it was. A `check` after that takes again what the shops said last.

What support needs:

<!-- examples/server/src/createSupport.ts -->

```ts
const get = (id: string) => perk.for({ type: "user", id });

return {
  explain: (id: string) => get(id).explain(),
  thank: (id: string, until: Date) => get(id).gift.give("pro", { until }),
  takeBack: (id: string) => get(id).gift.revoke("pro"),
  forget: (id: string) => get(id).forget(),
};
```

## Hear of changes

The jobs of Perk go into your Relay:

<!-- examples/server/src/createRelay.ts -->

```ts
export const createRelay = <TTransaction>({
  perk,
  store,
}: {
  perk: LumenPerk<TTransaction>;
  store: RelayStore<TTransaction>;
}) => new Relay({ store, jobs: { perk: perk.jobs } });
```

<!-- examples/server/src/relay.ts -->

```ts
import { postgres } from "@priemskiyyy/relay-postgres";

import { createRelay } from "src/createRelay";
import { perk } from "src/perk";
import { sql } from "src/sql";

export const relay = createRelay({ perk, store: postgres({ sql }) });
```

and `changed` into your worker:

<!-- examples/server/src/createWorker.ts -->

```ts
relay.worker({
  perk: {
    changed: async (change, { job }) => {
      const subject = SUBJECTS[change.kind];

      if (subject !== null && getBought(change) === change.plan) {
        await mail.send({ to: change.owner.id, subject, key: job.id });
      }

      news.tell(change);
    },
  },
});
```

**The worker has to run.** It asks the shops, so without it every webhook gets its 200, and nobody gets in:

<!-- examples/server/src/start.ts -->

```ts
const worker = createWorker(relay, { mail, news });

worker.start();
```

It may run in the process of your server or in one of its own, and in as many as you like. `relay doctor` of [`@priemskiyyy/relay-cli`](https://github.com/priemskiyyy/relay) says when jobs are late, so let your monitoring ask it.

| `change.kind` | What happened                                                                                                                                                               |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `opened`      | They have the plan now                                                                                                                                                      |
| `found`       | They had it before your server began to look. Without this one, every old customer would get a welcome                                                                      |
| `trouble`     | Their card was declined, and they are still in                                                                                                                              |
| `recovered`   | The trouble is over                                                                                                                                                         |
| `closed`      | They are out. `was.because` is `ended`, `payment`, `refunded` or `paused`. `was` is `null` when nothing ended: you took a gift back, or the purchase moved to somebody else |

A change is saved and ordered in one transaction, and only once every shop has answered about somebody. Your handler can still run twice, when the process dies in the middle, so give `job.id` to your mail service as the key.

A handler that throws is tried again, 12 times in about 40 minutes. Then the change is given up, and your worker says so: on the console, or to its `onError`, with `during: "job"`.

The changes of one owner come one after the other. Only one whose handler failed runs again later, and by then there may be newer ones: a welcome after the refund. So ask `perk.for(change.owner)` how it is now before you copy the state somewhere.

It is about a plan, however it came. Whoever buys `studio`, which includes `pro`, opens both, and you hear of both. `change.from.plan` is the one they bought. Where `was` is `null` there is none, and here nobody gets a goodbye for a gift:

<!-- examples/server/src/createWorker.ts -->

```ts
const getBought = (change: Change) => {
  if (change.kind === "closed") {
    return change.was?.plan ?? null;
  }

  return change.from.plan;
};
```

A gift counts at once, and `changed` hears of it at the next look: within a day, or right away after `relay.jobs.perk.look(owner)`.

### Forget

`forget()` removes the row, and a look that is planned or waits for a shop finds nobody and ends. Three things bring somebody back:

- **A webhook** of a shop where they still pay or are on a trial, also one that came before and waits because its shop is down. They get a welcome once more.
- **The daily look at everybody**, when it has begun already and they still pay somewhere.
- **Your own question.** `perk.for(owner).check()` keeps the answer, so end their session first.

So when somebody deletes their account, cancel at the shop, and forget them then: neither a webhook about what was canceled nor the daily look brings them back.

## Hono

<!-- examples/server/src/createApi.ts -->

```ts
const { need, routes } = hono({
  perk,
  jobs: relay.jobs.perk,
  owners: (context: Context<Env>) => listOwners(context.get("user")),
});
```

`routes` has `/entitlements` for the app, and one door for the webhooks of each shop: `/webhooks/phone` and `/webhooks/web`. `need` stands before a route of yours:

<!-- examples/server/src/createApi.ts -->

```ts
    .use("/perk/entitlements", signIn)
    .route("/perk", routes)
    .post(
      "/api/albums",
      signIn,
      need("albums", { used: (context) => countAlbums(context.get("user")) }),
      (context) => {
        const user = context.get("user");
        const count = countAlbums(user) + 1;

        albums.set(user, count);

        return context.json({ count }, 201);
      },
    )
```

It refuses in the words of `check`: `{ "status": "limit", "feature": "albums", "limit": 3, "used": 3, "plans": ["pro", "studio"] }`. The `status` is `plan` or `limit` (402) with the plans that would help, or `unknown` (503) when a shop never answered, which is no reason for a paywall. `need("albums")` without `used` does not compile, because it would let everybody in.

A count that is no number of at least 0 is a mistake of your code, so `need` and `check` throw and name the limit, and nobody gets in. Many clients of PostgreSQL give `count(*)` as text: write `count(*)::int`.

The client of Hono, `hc`, knows each no as well. Behind `response.status === 402`, `await response.json()` has the type of this refusal: its `status`, its `feature`, and the names of your plans.

An app on a phone is older than your server for a while. Let it take every 402 for a no, and every 503 for "try again", also when it does not know the `status`.

The webhooks check their own signatures. Do not put your sign-in before `/webhooks`, or no shop gets through.

### Two at the same moment

`need` looks before your handler runs, and holds nothing. Six requests at the same moment all see two albums of three, and make six more. A transaction alone does not help, because all six count before any of them has created something. Take a lock in it that only the requests of this one person wait for:

<!-- examples/server/src/createAlbum.ts -->

```ts
await transaction`select pg_advisory_xact_lock(hashtext(${owner}))`;

const [{ count } = { count: 0 }] = await transaction<{ count: number }[]>`
  select count(*)::int as count from albums where owner = ${owner}
`;

if (limit !== "unlimited" && count >= limit) {
  return null;
}

await transaction`insert into albums (owner, name) values (${owner}, ${name})`;
```

`null` is one too many: answer with a 402. `limit` comes from `check("albums")`, where only a `granted` has one, so refuse the others. Ask before the transaction and not inside: a question to Perk takes a connection of its own, and when everybody who waits for the lock holds one, there is none left.

## Any other server

`web` from `./web` is the same for everything that speaks `Request` and `Response`: Next.js, SvelteKit, Astro, Remix, Bun, Deno, Cloudflare Workers.

<!-- examples/server/src/createWebApi.ts -->

```ts
const { handle, need } = web({
  perk,
  jobs: relay.jobs.perk,
  owners: async (request) => {
    const user = await getUser(request);

    return user === null ? null : [{ type: "user", id: user }];
  },
});
```

`handle` answers `…/entitlements` for the app and `…/webhooks/phone` for each shop, below any path of yours. `owners` with `null` is nobody, and gets a 401. A webhook is never asked who it is. `need` answers with the refusal, or with `null` for whoever may:

<!-- examples/server/src/createWebApi.ts -->

```ts
const exportPhoto = async (request: Request) => {
  const no = await need(request, "hdExport");

  if (no !== null) {
    return no;
  }

  return Response.json({ width: 6_000 });
};
```

| Where               | How                                                                                                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js             | In `app/api/perk/[...path]/route.ts`: `export { handle as GET, handle as POST }`                                                                                            |
| SvelteKit           | In `src/routes/perk/[...path]/+server.ts`: `export const GET = ({ request }) => handle(request)`, and `POST` the same                                                       |
| Bun, Deno, a Worker | Call `handle(request)` for every path below `/perk/`                                                                                                                        |
| Express, Fastify    | `app.use("/perk", getRequestListener(handle))` with `@hono/node-server`, or `createServerAdapter(handle)` of `@whatwg-node/server`. It has to stand before `express.json()` |

A body that was parsed before has lost its signature, so nothing may read it first.

## Effect

<!-- examples/server/src/createProgram.ts -->

```ts
const { need } = effect({
  perk,
  owners: Effect.map(CurrentUser, ({ id }) => [{ type: "user", id }]),
});

return need("hdExport").pipe(
  Effect.map(() => "6000 px"),
  Effect.catchTag("NotIncluded", ({ plans }) =>
    Effect.succeed(`Try ${plans.join(" or ")}`),
  ),
);
```

A "no" is an error with a type: `NotIncluded`, `AccessUnknown`, and `LimitReached` for a limit.

## The app

The app reads your server through [`@priemskiyyy/perk-http`](../adapters/http), and keeps the last answer for the next start:

<!-- examples/server/src/page/perk.ts -->

```ts
export const perk = new Perk({
  schema,
  adapter: http({
    identify: session.switchTo,
    watch: (invalidate) => session.listen(() => invalidate()),
    request: remembered({
      request: readAnswer,
      storage: {
        read: () => localStorage.getItem("perk"),
        write: (text) => localStorage.setItem("perk", text),
      },
    }),
  }),
});
```

`readAnswer` is one call of your client. A 401 is thrown as a `PerkError`, because it is an answer and no missing internet:

<!-- examples/server/src/page/readAnswer.ts -->

```ts
if (status === 401) {
  session.end();

  throw new PerkError({
    code: "READ_FAILED",
    message: "Nobody is signed in any more.",
  });
}
```

`refresh()` in the app asks every shop. An ordinary read takes what the server knows. [Your own backend](../../docs/your-backend.md) goes through sign-in, a checkout and a start without internet.

## The table

`tables` from `./postgres` is the SQL of one table, `access`, with one row for each owner. Put it into your migrations, in the same database as Relay's jobs:

<!-- examples/server/src/migrate.ts -->

```ts
await sql.unsafe(tables);
await sql.unsafe(schema);
```

| Entry        | Store                                                | The transaction it shares with Relay |
| ------------ | ---------------------------------------------------- | ------------------------------------ |
| `./postgres` | `postgres({ sql })`, for postgres.js and Bun         | the `sql` of `sql.begin`             |
| `./pg`       | `pg({ pool })`                                       | the client                           |
| `./pglite`   | `pglite({ db })`                                     | the `tx`                             |
| `./drizzle`  | `drizzle({ db })`, over any PostgreSQL driver of it  | the `tx`                             |
| `./kysely`   | `kysely({ db })`. Its plugins do not touch the table | the `trx`                            |
| `./prisma`   | `prisma({ db })`                                     | the `tx`                             |

Every entry has `tables`, too. **Give Relay's store the same client or pool**: both save in one transaction, and no type can see it when they are two. For every other one there is `postgres({ driver })`, with the two functions of a [`Driver`](src/types/Driver.ts).

**Prisma removes tables that it does not know.** Tell it in `prisma.config.ts` that these two are not its own, or the next migration drops them:

```sh
experimental: { externalTables: true },
tables: { external: ["public.jobs", "public.access"] },
```

## Shops

| Adapter          | Asks                                             | Notes                                                                                                                                                                                                                                                                                                            |
| ---------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `revenuecat()`   | `GET /v1/subscribers/{id}`                       | The App User ID is your owner's id. Anonymous ids (`$RCAnonymousID:`) are nobody. A purchase that moves to another account closes it at the first one.                                                                                                                                                           |
| `adapty()`       | The profile, by customer user id                 | Instead of RevenueCat, not beside it. It has no word for a paused subscription, so that one is `ended`. The id goes into a header, so it has to be plain ASCII.                                                                                                                                                  |
| `polar()`        | The customer state, by external id               | `@polar-sh/sdk` 1.x. Create customers with your owner's id as `externalId`. Turn on a grace period for benefits, or a declined card locks people out at once: `perk check` tells you.                                                                                                                            |
| `stripe()`       | The subscriptions of a customer                  | Only subscriptions: for something paid once, call `gift.give` in your own webhook.                                                                                                                                                                                                                               |
| `paddle()`       | The subscriptions and transactions of a customer | Also what is paid once. A refund closes it when all of that item went back, at once or in parts. A card that never works ends as canceled or as paused there, whatever you chose at Paddle.                                                                                                                      |
| `lemonsqueezy()` | The customer, with subscriptions and orders      | No client, only a key. A subscription there is an order, too, so say with `once` which variants are paid once. Of an order, only the first item can be read.                                                                                                                                                     |
| `dodopayments()` | The subscriptions and payments of a customer     | Also what is paid once, alone or in one cart with a subscription. A refund of a part closes nothing, because the payment does not say of which one. A dispute names no customer in its webhook, so a lost one is noticed at the daily look.                                                                      |
| `creem()`        | The subscriptions and transactions of a customer | Also what is paid once. `expired` is a payment that never came.                                                                                                                                                                                                                                                  |
| `chargebee()`    | The subscriptions of a customer                  | Item prices, or the plans of the older catalog. Only subscriptions. A due invoice is a trouble for whoever pays by card, once its days to pay are over, by the terms of the subscription or else of the customer, and none for whoever pays by hand. The secret is the login of the webhook, as `user:password`. |

RevenueCat, Adapty and Polar know your owner's id. The others have ids of their own for a customer, so `customers` says who is who, from where you keep your people:

<!-- examples/server/src/createCustomers.ts -->

```ts
const customers: ShopCustomers = {
  idOf: (owner) => people.findCustomerId(owner),
  ownerOf: (id) => people.findOwner(id),
};
```

`null`, `undefined` and an empty id are nobody, and a shop is never asked about nobody.

At Chargebee you may leave it out, when you create each customer there with your owner's id. Paddle's sandbox, the test mode of Dodo Payments and a test site of Chargebee do not say so in their answers: set `isTest` there.

### The webhooks of each shop

Enter `https://your.app/perk/webhooks/web` at the shop, with your name of the adapter at the end. The shop signs with a secret, and that one goes into `webhook: { secrets }`. While you exchange it, list both, the new one first.

| Adapter          | The secret                                                                                                                                                                                         | What to send                                                        |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `revenuecat()`   | **Turn on the HMAC signing of the webhook: it is off by default.** The signing secret is shown once. The value for the `Authorization` header is something else, and alone it lets nothing through | everything                                                          |
| `adapty()`       | What you enter there as the value of the `Authorization` header, letter by letter                                                                                                                  | everything                                                          |
| `polar()`        | The secret of the webhook endpoint                                                                                                                                                                 | `customer`, `subscription`, `benefit_grant` and `order`             |
| `stripe()`       | The signing secret of this one endpoint, `whsec_…`                                                                                                                                                 | `customer.subscription.*`, `invoice.paid`, `invoice.payment_failed` |
| `paddle()`       | The secret key of the notification destination                                                                                                                                                     | `subscription`, `transaction` and `adjustment`                      |
| `lemonsqueezy()` | The signing secret that you choose                                                                                                                                                                 | everything                                                          |
| `dodopayments()` | The signing key of the webhook                                                                                                                                                                     | `subscription`, `payment` and `refund`                              |
| `creem()`        | The webhook secret                                                                                                                                                                                 | `subscription`, `checkout`, `refund` and `dispute`                  |
| `chargebee()`    | Turn on basic authentication, and choose a login: `user:password`                                                                                                                                  | everything                                                          |

A webhook without the right signature gets a 401. Your console hears of a wrong one, once an hour, and never of a missing one, because anybody can send that. So send a test from the page of the shop, and look there for the answer. Until the webhooks come through, whoever pays gets in only at `refresh()`, at the daily look, or when you ask about them for the first time.

A status that a shop did not have when this was written is an error and never a "no", so what somebody has stays as it is, and `onTrouble` hears of it.

An owner of your first type is known to the shops by the plain id, such as `ada`, and every other one with the type before it, such as `team:darkroom`.

<!-- examples/server/src/otherShops.ts -->

```ts
  web: stripe({
    sdk,
    webhook,
    customers,
    plans: {
      pro: { products: ["prod_pro"] },
      studio: { products: ["prod_studio"] },
    },
  }),
  phone: adapty({
    apiKey,
    webhook,
    plans: { pro: "premium", studio: null },
  }),
```

And the others:

<!-- examples/server/src/webShops.ts -->

```ts
  paddle: paddle({
    sdk: sdks.paddle,
    webhook,
    customers,
    plans: {
      pro: { products: ["pro_month"], once: ["pro_life"] },
      studio: { products: ["pro_studio"] },
    },
  }),
  lemonsqueezy: lemonsqueezy({
    apiKey,
    webhook,
    customers,
    plans: {
      pro: { variants: ["101"], once: ["102"] },
      studio: null,
    },
  }),
```

`once` is what is paid one time and brings the plan for ever.

What the shops say, and what it means here:

| At the shop                             | `access`  | And                                                                                             |
| --------------------------------------- | --------- | ----------------------------------------------------------------------------------------------- |
| Pays, or is on a trial                  | granted   | `ends.then` is `renews`                                                                         |
| Canceled, and paid until some day       | granted   | `ends.then` is `closes`                                                                         |
| Card declined, and the shop still waits | granted   | `trouble` is `payment`                                                                          |
| Card declined, and the shop gave up     | denied    | `was.because` is `payment`                                                                      |
| Paid back                               | denied    | `was.because` is `refunded`                                                                     |
| Paused                                  | denied    | `was.because` is `paused`, with the day of return if the shop knows it                          |
| The renewal should be here, and is not  | granted   | for `lateRenewal`, while Perk asks again                                                        |
| Never answered about them               | unknown   | unless something else opens it, or that shop does not sell it                                   |
| Is down now                             | as before | what it said last still counts, and Perk asks again every hour                                  |
| Canceled, and is down at the end        | denied    | also for whoever changed their mind since it last answered, until it answers again              |
| Is down since before a renewal          | unknown   | once `lateRenewal` is over. `changed` hears nothing of it: a `closed` needs a shop that said so |

Something else sells for you? An adapter is an object of the type [`ServerEntitlementAdapter`](src/types/ServerEntitlementAdapter.ts). `testServerEntitlementAdapter` from `./testing` says whether yours keeps the rules, and `testAccessStore` does the same for a store. [Writing a shop](../../docs/writing-a-shop.md) goes through one, for contracts that a sales team keeps by hand.

## Testing

`createTestPerk(perk)` from `./mock` takes your real server, with your plans and names, and exchanges the shops, the table and the clock:

<!-- examples/server/src/perk.test.ts -->

```ts
test("she cancels, and is out when it ends", async () => {
  const { customer, advance, getStory } = createTestPerk(perk);
  const ada = customer("ada");

  await ada.buy("pro", { at: "web", trial: "7d" });
  await advance("20d");
  await ada.subscription.cancel();
  await advance("30d");

  expect(await ada.check("filters")).toMatchObject({
    access: "denied",
    was: { because: "ended" },
  });
  expect(getStory()).toEqual(["pro opened", "pro closed"]);
});
```

`attack` plays the same story again for each webhook in it, and each time something else goes wrong with that one: it gets lost, it comes twice, or the shop is down for six hours. Two days later, `check` has to hold all the same.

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

Somebody who bought more than one thing needs a word on which: `ada.payment.fail({ at: "web", of: "pro" })`, with the shop, the plan, or both.

`createTestPerk` gives you the shops, too: `adapters.web.status = "down"` is an outage, and `"up"` ends it.

`customers` has everybody you will meet, from the one on a trial to the one who got the money back, for a loop in a test or the stories of a paywall.

## A playground

<!-- examples/server/src/playground.ts -->

```ts
export const playground = createPlayground(real.with({ store: memory() }), {
  webhooks: `http://localhost:${env.port}/perk/webhooks`,
  file: env.playgroundFile,
});

export const { perk } = playground;
```

Your server runs with this `perk` on your machine, and [the `perk` command](../cli) is the customer: `perk play ada buy pro --at web`. Your server gets a webhook with a right signature, asks a shop that lives in a file, and the open app unlocks. No real shop is asked. What somebody bought is in that file, and what your server knows of it in the `store`, so take `memory()` or a database of this machine. A playground opens only outside of production, and sends webhooks only to this machine.

So the file that you start says which of the two it is. `src/dev.ts` imports the `perk` of the playground, and `src/main.ts` the real one:

<!-- examples/server/src/main.ts -->

```ts
import { perk } from "src/perk";
import { relay } from "src/relay";
import { start } from "src/start";

start({ perk, relay, hostname: "0.0.0.0" });
```

[The example](../../examples/server) is all of this together: a server, a worker and a page.

## Behavior

- **The slower answer never wins.** Each fact has the time when the question was asked, and an older one is thrown away.
- **Best of all wins.** No plan, team or shop takes away what another one gives.
- **It looks by itself:** five minutes after a renewal, just before and just after an end, every hour while a renewal is late, and at everybody once a day. So when the webhook of a declined card gets lost, it is noticed within a day. That costs a few requests for each customer and shop, and some shops take only 240 a minute. So the daily look asks each shop about 60 customers a minute, and leaves room for whoever comes meanwhile. 10,000 customers take it under three hours. More than 86,000 take more than a day, so the looks of two days overlap and a shop is asked more often than that. A worker that was away asks at once for whatever is due. When a shop says that this is too much, Perk asks it again later, as after any failure.
- **A shop has ten seconds.** One that hangs counts as down.
- **An outage is told** after about an hour, through `onTrouble`, and Perk asks again every hour, for each customer that it looks at. It stays at that, however long the outage lasts. A webhook that comes in between is tried some more times in its first forty minutes, and joins that one look then. So let `onTrouble` count, rather than call somebody each time.
- **What fails is kept.** A look or a webhook that failed thirteen times, such as while your own database was away, waits in `relay.jobs.perk.failed()`, and `replay()` takes it again.
- **Ids that could be mistaken are refused**, such as a user called `team:42` when there are teams.
- **During an outage, somebody new is `unknown`** for everything that not everybody has. What `free` opens stays open. A limit is `unknown` too, because a plan could give more.

## What was not checked

The adapters run against fakes that were written from the declarations of the SDKs and the documentation of the shops. The types are checked against the real packages: `@polar-sh/sdk` 1.9.0, `stripe` 23.4.0, `@paddle/paddle-node-sdk` 3.13.0, `dodopayments` 2.68.0, `creem` 2.6.0 and `chargebee` 3.39.0. So are the signatures of their webhooks, with the code of each shop where it has some. For Lemon Squeezy, RevenueCat and Adapty there is no such code, only the documentation. The six libraries themselves then asked a server that is not the shop: a second page, a portal, a product that is gone, and an outage. Stripe's own `stripe-mock` takes every request, too. **No real shop was ever asked.** Before you go live, buy once in the sandbox of each shop, let it renew, and cancel it.

## Tests

Every adapter passes the conformance suite. Random lives of customers, with lost webhooks and outages, are compared with a judge of their own. The stores run against a real PostgreSQL, with races between processes, and each client was tried there. The packed package went through a purchase, from the webhook to `changed`, in Node 22, Bun 1.4, Deno 2.9 and the `workerd` of Cloudflare, without `nodejs_compat`. In Bun its own SQL kept the rows. The samples on this page are files of [the example](../../examples/server), which has its own tests and runs in Chromium.

## License

MIT
