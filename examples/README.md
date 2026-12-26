# Example applications

Every example is the same product: Lumen, a photo editor with a free tier and a Pro plan. Ada Lovelace is on Pro, Grace Hopper is on the free plan, and a signed-out visitor is a guest. Every gated feature asks Perk before it unlocks, and Perk asks your API through [`@priemskiyyy/perk-http`](../packages/adapters/http). In most of them that API runs inside the page, with its own sessions, latency and outages. In the last one it is [a real server](#the-server-example).

Run `pnpm build` from the repository root first. The examples import the built public packages.

| Example          | Run                                | What it shows                                                                                                                                               |
| ---------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [React](react)   | `pnpm --filter example-react dev`  | The full tour: switching accounts, fast switches, evidence and rechecks, a lab that breaks your API, and a timeline.                                        |
| [Vue](vue)       | `pnpm --filter example-vue dev`    | Lumen with `PerkProvider` and composables.                                                                                                                  |
| [Solid](solid)   | `pnpm --filter example-solid dev`  | Lumen with `PerkProvider` and accessors.                                                                                                                    |
| [Svelte](svelte) | `pnpm --filter example-svelte dev` | Lumen with `setPerk` and stores.                                                                                                                            |
| [Expo](expo)     | `pnpm --filter example-expo dev`   | A React Native Lumen over the same simulated API, which refreshes when the app returns to the foreground.                                                   |
| [Server](server) | `pnpm --filter example-server dev` | The whole product: [`perk-server`](../packages/server) behind Hono, a worker, a table in PostgreSQL, and a page that unlocks while somebody pays elsewhere. |

Each web example starts its Perk outside the framework, publishes it with the binding's provider, and reads entitlements by name through a `Register` augmentation. The Vue, Solid and Svelte examples show the access panel beside the app and mount the devtools through their binding's wrapper. The React example adds everything else the page can show.

## The server example

`pnpm --filter example-server dev` starts a server and a page at `http://127.0.0.1:5173`. The shops are a [playground](../packages/server#a-playground), and the tables live in the process, so it needs no database and no account. Then, in `examples/server`, be the customer:

```sh
pnpm exec perk play ada buy pro --at web
pnpm exec perk play ada payment.fail
pnpm exec perk why ada
```

Start reading at `src/perk.ts`, which says what is sold, and go on with `src/createApi.ts` and `src/createWorker.ts`. `src/main.ts` is the start for the real shops, with PostgreSQL: `pnpm migrate` makes the tables. `.env.example` holds made-up keys, and a real environment wins over it.

## Shared code

`examples/shared` is the `example-shared` workspace package:

- `lumen/` holds the domain: the accounts and plans, the schema, the filters and export formats, your API with its sessions, latency, outages and network log, the runtime that keeps the switch log and the diagnostics timeline, and every state in words.
- `ui/` holds the Tailwind theme, the class recipes and the Phosphor icons that the Vue, Solid and Svelte examples draw as CSS masks.

The examples run everything inside the page, the app or your machine, so they need no provider account and send nothing over the network.

## Tests

`pnpm vitest run --project example-react` and the matching `example-vue`, `example-solid` and `example-svelte` projects run the unit tests, which `pnpm test:unit` includes. `pnpm test:examples` builds the packages and the web examples and drives them in Chromium with Playwright at phone and desktop widths, and drives the Expo app's web export. For the server example it starts the server, and runs the built `perk` command beside the open page. Nothing here runs the Expo app on a device.
