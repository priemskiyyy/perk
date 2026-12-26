---
description: "How Perk's runtime keeps its guarantees: the owners of state, the path of a read and of a switch, the principles, and the test that guards each invariant."
---

# Runtime architecture

Perk guarantees which subject an access decision belongs to, when it is read again, and what is known about it. It claims nothing about the decision itself: that is the provider's. This page describes the parts that keep the guarantee and names the test that guards each rule.

## Owners

Every piece of state has one owner, and only the first three rows are exported.

| Owner                                         | Responsibility                                                                                                 |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `Perk`                                        | The facade. Validates configuration, creates every handle, owns the phase: idle, opening, started or disposed. |
| `createEntitlementAdapter`                    | The adapter contract's bookkeeping: `dispose` once, and silence from the moment it starts.                     |
| `createMockAdapter`, `testEntitlementAdapter` | The deliberately scriptable provider, and the contract every adapter must keep.                                |
| `Connection`                                  | One open session: the switch queue, read coalescing, deadlines, the recheck timer and the commit.              |
| `createAcceptedSnapshot`                      | Asks the adapter's snapshot for each requested key once, and freezes the copy Perk publishes.                  |
| `getDiagnostics`                              | The view behind `perk.diagnostics`: safe to log, with no user id and no provider payload.                      |
| `ValueStore`                                  | The one root state every public observable selects from, with notification that survives reentrancy.           |

## The path of a read

1. A read is requested by `start`, `refresh`, an adapter's `invalidate` or a recheck. A pending read coalesces with the next one and keeps the stronger mode; a manual refresh joins a refresh already in flight.
2. The read waits for the provider to be free: one provider call runs at a time, and a queued switch goes first.
3. The adapter reads, under a deadline. Its snapshot answers `entitlement(key)` for each requested key, so no key can be missed.
4. A result of a superseded generation, a timed-out call or a disposed session is dropped.
5. The snapshot's subject must match the binding: any subject at a start without an identity, the requested user after a switch, and afterwards the exact subject key the first read proved. A mismatch clears access and fails with `IDENTITY_MISMATCH`.
6. Status, the snapshot and every access change in one commit, and the earliest future `recheckAt` schedules the one recheck timer.

## The path of a switch

1. `identity(id)` for the bound subject does nothing, and the same switch requested twice shares one promise.
2. Otherwise the generation increments, every read of the previous subject fails with `SUPERSEDED`, and access, the snapshot, evidence and the recheck are cleared and published before anything else happens.
3. The provider is called once any call still in flight has settled. Only the latest requested switch runs: one replaced while waiting never reaches the provider.
4. A successful switch is followed by one read, which proves the new subject.

## Principles

1. `unknown` is information, not denial. Nothing in Perk turns a missing, failed or indeterminate answer into `denied`.
2. Observation is not revalidation. `observedAt` is Perk's clock, `now`, which defaults to `Date.now` and is handed to adapters too; `revalidatedAt` comes only from an adapter that proves it.
3. One subject's access never becomes another's. Access is cleared before a switch reaches the provider, and a read of another subject is rejected.
4. One provider snapshot is one commit.
5. The provider sees one Perk call at a time, and every call has a deadline. A read that outlives it is abandoned; a switch that outlives it fails, but keeps the provider busy until it settles. Work that waits behind a call has a deadline of its own, so it fails as well instead of waiting forever.
6. The core never branches on an adapter name, and types rule out what they can: an adapter cannot leave a requested key undecided.
7. Observation is passive. Reading a status, a handle, a native value or the diagnostics opens nothing.

## Invariants and the tests that guard them

| Invariant                                            | Test                                                                                                                 |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Constructing and observing is cold                   | `importing and constructing is inert: no timer, no session, no read`                                                 |
| Every entitlement changes in one commit              | `one snapshot updates every entitlement and the raw snapshot in the same commit`                                     |
| Access listeners skip refresh-only changes           | `access listeners run only when access changes, not when a refresh starts or ends`                                   |
| A switch clears access before the provider is called | `a switch clears access, native records and evidence before the provider is called`                                  |
| Only the latest switch reaches the provider          | `A to B to C while A's switch is held: B never reaches the provider, and only C publishes`                           |
| A failed switch never restores the previous subject  | `a failed switch leaves access unknown and never restores the previous subject`                                      |
| A retried start retries its switch                   | `a later start retries a failed switch before it reads`                                                              |
| A bare start never switches the provider away        | `a bare start after a mismatch reads again and never switches the provider back`                                     |
| A timed-out switch never overlaps the next one       | `a switch that outlives its deadline keeps the provider busy until it settles, so the next switch never overlaps it` |
| A mismatch is recovered by asking for the subject    | `after a mismatch, asking for the bound subject switches the provider back to it`                                    |
| Reads never overlap a switch                         | `the provider is never switched while a read is still in flight`                                                     |
| A superseded read never publishes                    | `a switch rejects the previous subject's reads as SUPERSEDED and never publishes them`                               |
| A subject changed behind Perk is rejected            | `a subject switched behind Perk's back is rejected, and access becomes unknown`                                      |
| Two anonymous subjects never share access            | `another anonymous key is another subject, even though both are anonymous`                                           |
| Anonymous twice creates no second anonymous subject  | `asking for anonymous while anonymous creates no second anonymous subject`                                           |
| A refresh is never satisfied by a weaker read        | `a refresh during a weaker read is not satisfied by it: one stronger read follows`                                   |
| A refresh after a change waits for the read after it | `a refresh asked after a change reported during a refresh waits for the read that follows the change`                |
| A change during a read gets exactly one follow-up    | `changes reported during a read coalesce into exactly one follow-up read`                                            |
| A failed refresh keeps access and evidence           | `a failed refresh keeps the subject's access and evidence, and rejects with the provider's error`                    |
| A hung provider call cannot wedge Perk               | `a read that never answers fails with TIMEOUT, frees the provider, and its late answer is ignored`                   |
| Nothing waits forever behind a hung switch           | `identity behind a switch that never answers fails with TIMEOUT too, and nothing stays loading`                      |
| All of it at once, in any order                      | `1000 random stories with a provider that is late, fails or hangs, and Perk keeps every promise`                     |
| A recheck reads again and never revokes              | `a recheck reads again and never changes access by itself`                                                           |
| A past or invalid recheck never loops                | `a recheckAt that is not a real time schedules nothing`                                                              |
| Evidence is published as proven                      | `the adapter's evidence is published as it proved it, and a refresh upgrades none of it`                             |
| Perk's clock is the application's                    | `the clock passed as now stamps observedAt and times the recheck`                                                    |
| A missing amount is never unlimited                  | `a limit that is granted without an amount is unknown, and never unlimited or none`                                  |
| Limit listeners skip refresh-only changes            | `listeners run when the amount changes, and not when a refresh brings the same one`                                  |
| A refresh never answers from memory                  | `a refresh without internet rejects, and access stays`                                                               |
| Memory never outlives what was granted               | `the end comes while the application is open and without internet, and Perk notices by itself`                       |
| Diagnostics name no user                             | `diagnostics follow the accepted snapshot and name no user`                                                          |
| Prototype names are ordinary names                   | `names like __proto__, constructor and toString are ordinary entitlements`                                           |
| A listener's reentrant switch is not overwritten     | `a listener that switches subjects is not overwritten by the commit that notified it`                                |
| Dispose is synchronous, idempotent and final         | `after dispose, access is unknown, native values are null and nothing settles into it`                               |
| A dispose during a switch settles every promise      | `a Perk disposed while a switch is being replaced rejects the new switch with DISPOSED`                              |
| A superseded switch never reaches the provider       | `a switch whose signal has aborted leaves the subject alone`, in every managed adapter's conformance run             |
| A React provider starts nothing, even in Strict Mode | `mounting the provider and every hook, in Strict Mode, starts nothing and opens nothing`                             |
| Server rendering reads unknown and hydrates cleanly  | `a server render reads unknown and idle, and a started client hydrates without a mismatch`                           |

Every rule above was also broken on purpose, one at a time, and the suite went red for each.
