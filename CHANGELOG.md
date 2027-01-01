# Changelog

## @priemskiyyy/perk 0.1.1 - 2027-01-01

- Fixed: a customer whose subscription renewed could lose access while the app stayed open. Perk read again in the very second of the expiry, and RevenueCat answered "not active", because it books the renewal a moment later. Nothing asked again after that, until the next refresh or start. Now Perk reads 5 seconds after the time an adapter gives as `recheckAt`, and while the answer brings no newer time it reads again after 10, 20, 40 seconds and so on, for an hour at most. This holds for every adapter that reports an expiry, and none of them changes.
- An answer from an SDK's own cache, still granted and with the time that has passed, is asked again in the same way. Before, it stood until the next event.
- `perk.diagnostics.get().recheckAt` is the time of that read, so it is 5 seconds later than before. A test that moves its clock exactly to an expiry has to move it 5 seconds further.

## @priemskiyyy/perk-revenuecat 0.1.1 - 2027-01-01

- The README no longer says to call `perk.refresh()` at every return to the foreground. A refresh deletes what the SDK keeps on the device, so a customer who returned without internet had no plan at the next start without internet. The SDK asks by itself when the app returns and its answer is old, and Perk hears of it. If your app refreshes when it becomes active, remove that. The code has not changed.
- Update `@priemskiyyy/perk` to 0.1.1 with it: that one keeps the access through a renewal while the app is open.

## @priemskiyyy/perk-revenuecat-capacitor 0.1.1 - 2027-01-01

- The README no longer says to call `perk.refresh()` at every return to the foreground, for the same reason as in perk-revenuecat 0.1.1. The code has not changed.

## @priemskiyyy/perk-server 0.3.0 - 2026-12-31

- **Breaking:** the table `access` is asked through the store of Relay. `postgres({ store })` from `./postgres` takes what any function of `@priemskiyyy/relay-postgres` returns, and Relay gets the same one. `./pg`, `./pglite`, `./drizzle`, `./kysely`, `./prisma`, `postgres({ sql })`, `postgres({ driver })` and the types of the clients are gone. To change over, make the store once and give it to both:

  ```ts
  const jobs = pg({ pool }); // from @priemskiyyy/relay-postgres/pg

  new PerkServer({ store: postgres({ store: jobs }), ...options });
  new Relay({ store: jobs, jobs: { perk: perk.jobs } });
  ```

  `tables` comes from `./postgres` only, and the table itself has not changed. A `driver` of yours goes to `postgres({ driver })` of `@priemskiyyy/relay-postgres`.

- Requires `@priemskiyyy/relay-postgres` 0.1.1 for `./postgres`, which requires `@priemskiyyy/relay` 0.1.1. Update the three together, and `@priemskiyyy/perk-cli` to 0.1.2 if you have it. With `pg`, and with Drizzle over it, relay-postgres 0.1.1 also refuses a question of your own that comes after the end of its transaction. [Its changelog](https://github.com/priemskiyyy/relay/blob/main/CHANGELOG.md) has the rest.

## @priemskiyyy/perk-cli 0.1.2 - 2026-12-31

- Takes `@priemskiyyy/perk-server` 0.3, too.

## @priemskiyyy/perk 0.1.0 - 2026-12-28

- First release. `Perk` holds typed, reactive entitlement state over one entitlement authority: every entitlement is `unknown`, `granted` or `denied`, read synchronously and observed through listeners that run only when access changes.
- `entitlement({ key? })` declares an entitlement, and `key` maps the application's name to the provider's. Two names may share one provider key.
- `limit({ key? })` declares how many the subject may have. `perk.limit(name)` reads a number, `unlimited` or `unknown`: a denied limit is `0`, and one that is granted without an amount is `unknown`. It compiles only over an adapter that declares `limits`.
- One provider snapshot updates every entitlement, the raw `snapshot` and the evidence in one commit.
- `start({ identity? })` and `identity(id)` switch the provider's subject to a user id, or to the anonymous subject with `null`. Access is cleared before the provider is called, provider calls never overlap, only the latest requested subject is switched to, and a read of any other subject is rejected with `IDENTITY_MISMATCH`.
- `refresh()` asks the adapter for its strongest read. Concurrent refreshes share one read, a refresh during a weaker read gets one stronger follow-up, and changes reported during a read get exactly one.
- A failed read keeps the subject's access and evidence, and never becomes a denial. Every provider call has a deadline, 10 seconds by default. A switch that outlives it fails with `TIMEOUT` but keeps the provider busy until it settles, so two switches never overlap.
- `recheckAt` hints schedule one timer for the earliest future time, which reads again and never revokes access by itself.
- Evidence says what the adapter proved: `source`, `issuedAt`, `revalidatedAt` and `integrity`, with `observedAt` stamped by Perk.
- Errors are `PerkError`s with a `code`: `INVALID_CONFIGURATION`, `NOT_STARTED`, `DISPOSED`, `UNSUPPORTED`, `SUPERSEDED`, `TIMEOUT`, `OPEN_FAILED`, `IDENTITY_FAILED`, `READ_FAILED` or `IDENTITY_MISMATCH`.
- `diagnostics` is a view for inspectors and logs: the adapter, the status, whether the subject is anonymous, the next recheck, and each entitlement's provider key, access and recheck time. It holds no user id and no provider payload: an error keeps only its code and message.
- `now` replaces the clock behind `observedAt` and rechecks, `Date.now` by default. Adapters receive it in `open`, to stamp the times they prove.
- Calling `start()` again joins the start in progress, retries a switch that failed, or reads again after any other failure, and never switches the provider away from its subject. `start({ identity: undefined })` is refused, so `identity: user?.id` cannot quietly keep the provider's user. `identity(id)` for the bound subject switches back to it after an `IDENTITY_MISMATCH`.
- A refresh asked after a provider reported a change waits for the read that follows the change, never for an older refresh.
- `createEntitlementAdapter` adds the contract's bookkeeping to a provider mapping. `createMockAdapter` is under `./mock`, with `createTestPerk`, which puts it behind the application's own Perk, and the `testEntitlementAdapter` conformance suite under `./testing`, which skips the change-event checks for providers that report no changes.

## @priemskiyyy/perk-server 0.2.0 - 2026-12-30

- **Breaking:** the body of a refusal from `need`, in `./hono` and in `./web`, has a `status` in the words of `check`, where it had a `code` of its own. `NOT_INCLUDED` is `plan`, `LIMIT_REACHED` is `limit` and `ACCESS_UNKNOWN` is `unknown`. The other fields and the 402 and 503 stay. To change over, write `refusal.status === "limit"` for `refusal.code === "LIMIT_REACHED"`.
- An app that is installed already looks for `code` and does not find it. It lets nobody in, because your route does not run and the answer is still a 402 or a 503, but it cannot say why, and one that takes every unknown `code` for "not in your plan" shows a paywall during an outage. So first release an app that understands both, and update the server when most people have it.
- **Breaking:** a count that is no finite number of at least 0 throws `INVALID_CONFIGURATION` with the name of the limit, in `check` and in every `need`. In 0.1.0, `null`, `""`, `false`, `[]` and a negative number were less than the limit and let everybody in, and so did `undefined` from `used` in `./hono`. If your count comes as text, as `count(*)` does from many clients of PostgreSQL, write `count(*)::int` or `Number(count)`.
- `need("widgets")` without its count throws, too. It has never compiled, but where nobody compiles it let everybody in whose plan allows one.
- Requires `@priemskiyyy/relay` and `@priemskiyyy/dock` 0.1.0, their first releases. The range began at 0.0.0 before, which is no version that has anything in it.
- Durations such as `"30d"` are read by [Noon](https://github.com/priemskiyyy/noon), which is bundled, so there is nothing more to install. They become whole milliseconds, and one that is too long to count exactly is refused.

## @priemskiyyy/perk-cli 0.1.1 - 2026-12-30

- Takes `@priemskiyyy/perk-server` 0.2, too.
- `--every` and `--trial` of `perk play` take a part of a unit, too, such as `1.5h`.

## @priemskiyyy/perk-server 0.1.0 - 2026-12-28

- First release. `PerkServer` answers who may use what, wherever they paid: plans over one schema, and one adapter for each shop. `free` names everything, a plan says what it adds, and `includes` takes another one with it.
- `perk.for(owner, ...others)` answers with `check`, `state`, `refresh`, `owns`, `manage`, `explain` and `snapshot`, gives with `gift`, and forgets with `forget`. Every answer says why, and a "no" names the plans that would help.
- Shops: `revenuecat()`, `adapty()`, `stripe()`, `polar()` for `@polar-sh/sdk` 1.x, `paddle()`, `lemonsqueezy()`, `dodopayments()`, `creem()` and `chargebee()`. `once` is what is paid one time, at the shops that sell it. `testServerEntitlementAdapter` under `./testing` tests your own.
- `perk.jobs` runs in Relay and checks webhooks with its Dock. A webhook is only a reason to ask the shop, `changed` hears each change once, and everybody is looked at once a day.
- `memory()`, and one table in PostgreSQL over postgres.js, Bun, `pg`, PGlite, Drizzle, Kysely or Prisma, each under an entry of its name. `testAccessStore` tests a store of your own.
- `need` and `routes` for Hono 4 and 5 under `./hono`, `need` and `ask` for Effect 4.2 under `./effect`, and `need` and `handle` under `./web` for every server that speaks `Request` and `Response`.
- `createTestPerk`, `attack` and `customers` under `./mock`, and `createPlayground` under `./play`, which runs your own server on shops that live in a file.
- Requires `@priemskiyyy/perk` 0.1, `@priemskiyyy/relay` and `@priemskiyyy/dock`.

## @priemskiyyy/perk-cli 0.1.0 - 2026-12-28

- First release. `perk why`, `look`, `gift`, `check` and `play`, each with `--json` for a program, over the `perk.config.ts` of your project or the file of `--config`.
- `perk check` compares your plans with what your shops really sell, and only reads. `perk play` lets something happen at a shop of your playground, and never asks a real one.
- Requires `@priemskiyyy/perk-server` 0.1 and Node 22.18 or 24.11.

## @priemskiyyy/perk-react 0.1.0 - 2026-12-28

- First release. `PerkProvider`, `usePerk`, `usePerkStatus`, `useEntitlement`, `useEntitlementStatus` and `useNativeEntitlement`, which take a handle or a registered name.
- The provider owns no lifetime: it never starts or disposes the Perk. On the server and the hydrating render, access reads `unknown` and status `idle`.
- Requires `@priemskiyyy/perk` 0.1 and React 18.2 or 19.
- `useLimit()` observes the amount of one limit.

## @priemskiyyy/perk-revenuecat 0.1.0 - 2026-12-28

- First release. `revenuecat({ sdk })` reads `CustomerInfo` from the configured `Purchases` class: active entitlements are granted, the App User ID is the subject, `requestDate` and Trusted Entitlements become evidence, and expiries become recheck hints.
- Users switch through `logIn`, and the anonymous subject through `logOut` only when the user is not anonymous. Reads bracket the App User ID to reject a switch made during the read. `refresh()` invalidates RevenueCat's cache first.
- Requires `@priemskiyyy/perk` 0.1 and `react-native-purchases` 10 to 12.

## @priemskiyyy/perk-adapty 0.1.0 - 2026-12-28

- First release. `adapty({ sdk })` reads the `AdaptyProfile`: active access levels are granted, the profile id is the subject's key and `customerUserId` the user, and expiries become recheck hints. No freshness is claimed, because `getProfile()` falls back to the cache silently.
- Users switch through `identify`, and the anonymous subject through `logout` only when the profile is not anonymous.
- Requires `@priemskiyyy/perk` 0.1 and `react-native-adapty` 4.

## @priemskiyyy/perk-superwall 0.1.0 - 2026-12-28

- First release. `superwall({ sdk })` reads Superwall's subscription status from the configured `SuperwallExpoModule`: `UNKNOWN` leaves every entitlement `unknown`, `INACTIVE` denies them, and `ACTIVE` grants the entitlements it lists. `appUserId` is the user, and the alias the anonymous subject's key.
- Users switch through `identify`, and the anonymous subject through `reset` only when the user is identified. Reads bracket the user to reject a switch made during the read. Status changes invalidate through `subscriptionStatusDidChange`.
- Requires `@priemskiyyy/perk` 0.1 and `expo-superwall` 1.

## @priemskiyyy/perk-qonversion 0.1.0 - 2026-12-28

- First release. `qonversion({ sdk })` reads `checkEntitlements()` from the initialized Qonversion instance: active entitlements are granted, `identityId` is the user, and expirations become recheck hints. No freshness is claimed, because the SDK falls back to its cache silently.
- Users switch through `identify`, and the anonymous subject through `logout` only when the user is identified. Reads bracket the user to reject a switch made during the read.
- No Qonversion listener is set, because the SDK's one slot also carries the application's deferred purchases: call `perk.refresh()` after a purchase.
- Requires `@priemskiyyy/perk` 0.1 and `@qonversion/react-native-sdk` 10.

## @priemskiyyy/perk-revenuecat-web 0.1.0 - 2026-12-28

- First release. `revenuecatWeb({ sdk })` reads `CustomerInfo` from the shared instance of the `Purchases` class the application configured: active entitlements are granted, the App User ID is the subject, `requestDate` becomes evidence, and expirations become recheck hints.
- Users switch through `changeUser`, and the anonymous subject through a new anonymous App User ID only when the user is not anonymous. Reads bracket the App User ID to reject a switch made during the read.
- purchases-js keeps no cache of `CustomerInfo` and reports no changes, so `refresh()` reads like any other read, and nothing is claimed about freshness.
- Requires `@priemskiyyy/perk` 0.1 and `@revenuecat/purchases-js` 1.

## @priemskiyyy/perk-revenuecat-capacitor 0.1.0 - 2026-12-28

- First release. `revenuecatCapacitor({ sdk })` reads `CustomerInfo` from the configured Capacitor `Purchases` plugin, with the React Native adapter's mapping: active entitlements, Trusted Entitlements as integrity, `requestDate` as evidence and expirations as recheck hints.
- Users switch through `logIn`, and the anonymous subject through `logOut` only when the user is not anonymous. `refresh()` invalidates RevenueCat's cache first.
- The change listener's id arrives asynchronously; a dispose before it arrives removes the listener once it does.
- Requires `@priemskiyyy/perk` 0.1 and `@revenuecat/purchases-capacitor` 13 to 15.

## @priemskiyyy/perk-adapty-capacitor 0.1.0 - 2026-12-28

- First release. `adaptyCapacitor({ sdk })` reads the `AdaptyProfile` from the activated Capacitor plugin, with the React Native adapter's mapping. No freshness is claimed.
- Users switch through `identify`, and the anonymous subject through `logout` only when the profile is not anonymous. Profile loads invalidate through `onLatestProfileLoad`, whose handle is removed once it arrives.
- Requires `@priemskiyyy/perk` 0.1 and `@adapty/capacitor` 4.

## @priemskiyyy/perk-devtools 0.1.0 - 2026-12-28

- First release. `new PerkDevtools({ perk, now?, native? })` mounts a read-only inspector into a shadow root: the adapter, the status, whether the subject is anonymous, the evidence, the next recheck, every entitlement's provider key and access, and a timeline of status, subject and access changes.
- It reads only `perk.diagnostics`, which names no user. `native: true` adds a tab with the provider's raw snapshot. Mounting, opening and closing never start, refresh or dispose the Perk; only its Refresh button calls `perk.refresh()`.
- Wrappers: `PerkDevtools` components under `./react`, `./vue` and `./solid`, and a `createDevtools` attachment under `./svelte`.
- Requires `@priemskiyyy/perk` 0.1; each wrapper requires its framework: React 18.2 or 19, Vue 3.5, Solid 1.8, Svelte 5.29.
- The amounts of limits stand beside the entitlements, and their changes on the timeline.

## @priemskiyyy/perk-stripe 0.1.0 - 2026-12-28

- First release. `stripe({ sdk, customer })` reads a customer's active entitlements on the server, paging through Stripe's list: a feature's `lookup_key` is granted while it is listed. Every read is a request to Stripe's API, so the evidence says `network`, with `revalidatedAt` stamped by Perk's clock.
- The subject is fixed: one Perk serves one request. Nothing that creates, changes or charges is called.
- Requires `@priemskiyyy/perk` 0.1 and `stripe` 22 or 23.

## @priemskiyyy/perk-chargebee 0.1.0 - 2026-12-28

- First release. `chargebee({ sdk, customer })` reads Chargebee's consolidated entitlements for a customer on the server: a feature is granted while `is_enabled` is true, and `value` stays on the native record. The evidence says `network`, and Chargebee's view is eventually consistent after subscription changes.
- The subject is fixed: one Perk serves one request.
- Requires `@priemskiyyy/perk` 0.1 and `chargebee` 3.

## @priemskiyyy/perk-stigg-node 0.1.0 - 2026-12-28

- First release. `stiggNode({ sdk, customer })` reads one boolean entitlement per requested feature on the server. An answer Stigg served from a fallback is `unknown`, never `denied`. No freshness is claimed, because the SDK may answer from its cache.
- The subject is fixed: one Perk serves one request.
- Requires `@priemskiyyy/perk` 0.1 and `@stigg/node-server-sdk` 5 or 6.

## @priemskiyyy/perk-stigg 0.1.0 - 2026-12-28

- First release. `stigg({ sdk })` reads boolean entitlements from the initialized browser client. Fallback answers, such as before a customer is set, are `unknown`. Entitlement updates invalidate through Stigg's listener.
- Customers switch through `setCustomerId`, and the anonymous subject through `clearCustomer`. A customer loaded outside Perk fails the read with `IDENTITY_MISMATCH`, because the SDK does not expose the current customer.
- Requires `@priemskiyyy/perk` 0.1 and `@stigg/js-client-sdk` 5 or 6.

## @priemskiyyy/perk-clerk 0.1.0 - 2026-12-28

- First release. `clerk({ sdk })` reads the features of Clerk Billing from the session token of the Clerk that your application loaded. Keys take Clerk's scopes, such as `org:sso`. A token without Billing claims is `unknown`, where Clerk's `has()` says `false`.
- The session fixes the subject: one Perk for each user and organization. A sign-in under the same Perk ends in `IDENTITY_MISMATCH`, and never in the access of somebody else.
- `refresh()` asks for a new token, and Perk reads again when one ends.
- Requires `@priemskiyyy/perk` 0.1 and Clerk's `@clerk/shared` 4.

## @priemskiyyy/perk-kinde 0.1.0 - 2026-12-28

- First release. `kinde({ sdk })` reads what the plans of the signed-in user and their organization open, on every page of Kinde's Account API, with amounts. An outage is `unknown`, where Kinde's `hasBillingEntitlements` says `false`.
- The session fixes the subject: one Perk for each user and organization. A read during which the session changes fails, so nobody sees the pages of two people.
- Requires `@priemskiyyy/perk` 0.1 and Kinde's `@kinde/js-utils` from 0.25.

## @priemskiyyy/perk-schematic 0.1.0 - 2026-12-28

- First release. `schematic({ apiKey, context })` reads flags and the amounts of metered features from Schematic's API, for the company and the user that `context` names. An error and a flag that Schematic has not got are `unknown`.
- `context` names the company and the user behind an id, and `perk.identity()` switches through `setContext`.
- `getContextSignature` signs a context, and `watch` says when to read again.
- Requires `@priemskiyyy/perk` 0.1.

## @priemskiyyy/perk-autumn 0.1.0 - 2026-12-28

- First release. `autumn({ sdk, customer })` asks one check for each requested feature on the server, with amounts. An answer that lets everybody in because a service is down is `unknown`, and fails the read once there was a real one, so everybody keeps what they had. It records no usage and creates no customer.
- The subject is fixed: one Perk serves one request.
- Requires `@priemskiyyy/perk` 0.1 and `autumn-js` 1.6.

## @priemskiyyy/perk-openmeter 0.1.0 - 2026-12-28

- First release. `openmeter({ sdk, customer })` reads a customer's access and amounts on the server, in one request.
- The subject is fixed: one Perk serves one request.
- Requires `@priemskiyyy/perk` 0.1 and `@openmeter/sdk` 1, which is a beta.

## @priemskiyyy/perk-recurly 0.1.0 - 2026-12-28

- First release. `recurly({ sdk, account })` reads the whole list of an account's entitlements on the server, by the code of the customer permission.
- The subject is fixed: one Perk serves one request.
- Requires `@priemskiyyy/perk` 0.1 and `recurly` 4.

## @priemskiyyy/perk-salable 0.1.0 - 2026-12-28

- First release. `salable({ sdk, grantee, owner })` reads everything a grantee has access to on the server, in one request, and looks again when an entitlement expires. A grantee that Salable does not know is `unknown`.
- The subject is fixed: one Perk serves one request.
- Requires `@priemskiyyy/perk` 0.1 and `@salable/sdk` 1.

## @priemskiyyy/perk-vue 0.1.0 - 2026-12-28

- First release. `PerkProvider`, `usePerk`, `usePerkStatus`, `useEntitlement`, `useEntitlementStatus` and `useNativeEntitlement`, which take a handle or a registered name as a value, a ref or a getter, and return read-only refs.
- The provider owns no lifetime. Until a component is mounted, and on the server, access reads `unknown` and status `idle`, so server markup and hydration agree. Keep a Perk in `shallowRef` or `markRaw`: a deep reactive proxy cannot reach its private fields.
- Requires `@priemskiyyy/perk` 0.1 and Vue 3.5.
- `useLimit()` observes the amount of one limit.

## @priemskiyyy/perk-solid 0.1.0 - 2026-12-28

- First release. `PerkProvider`, `usePerk`, `usePerkStatus`, `useEntitlement`, `useEntitlementStatus` and `useNativeEntitlement`, which take a handle or a registered name as a value or an accessor, and return accessors.
- The provider owns no lifetime. Until a component is mounted, and on the server, access reads `unknown` and status `idle`.
- Requires `@priemskiyyy/perk` 0.1 and Solid 1.8.
- `useLimit()` observes the amount of one limit.

## @priemskiyyy/perk-svelte 0.1.0 - 2026-12-28

- First release. `setPerk` and `getPerk`, and the readable stores `entitlementStore`, `entitlementStatusStore`, `nativeEntitlementStore` and `perkStatusStore`, with optional selections that notify only when the selected value changes.
- Subscribing starts nothing. Stores read the Perk's current state wherever they run, the server included.
- Requires `@priemskiyyy/perk` 0.1 and Svelte 5.
- `limitStore()` observes the amount of one limit, with an optional selection.

## @priemskiyyy/perk-http 0.1.0 - 2026-12-28

- First release. `http({ request, identify? })` makes your own entitlements client an adapter: `request({ keys, mode, signal })` returns the subject, a record of decisions and optional evidence, and your response type flows through to the native records. A key the record leaves out is denied.
- Without `identify`, the request's credentials decide the subject and `perk.identity()` rejects with `UNSUPPORTED`. With it, `perk.identity()` runs your sign-in change, and the next read must prove the new subject.
- Requires `@priemskiyyy/perk` 0.1.
- `limit` on a record is the amount of a declared `limit()`, `watch` asks again when the application says that the answer may have changed, and `remembered()` keeps the last answer for a start without internet, or with one where nothing answers.
- `parseSnapshot()` checks what the backend sent, and says which field is wrong.

## @priemskiyyy/perk-revenuecat-rest 0.1.0 - 2026-12-28

- First release. `revenuecatRest({ project: { id, key }, customer, fetch? })` reads a customer's active entitlements from RevenueCat's REST API v2 on the server, mapped to lookup keys through the project's entitlement catalog, with expirations as recheck hints. The evidence says `network`, with `revalidatedAt` stamped by Perk's clock.
- A customer RevenueCat has never seen holds nothing; a key the catalog does not name reads `unknown` when an active entitlement is missing from the catalog. Pagination never leaves `https://api.revenuecat.com`, and a revisited page fails the read.
- The key is a secret v2 key: keep it on the server. The subject is fixed, so one Perk serves one request.
- Requires `@priemskiyyy/perk` 0.1.
