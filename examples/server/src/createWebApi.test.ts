import { createTestPerk } from "@priemskiyyy/perk-server/mock";
import { memory } from "@priemskiyyy/relay/testing";
import { expect, test } from "vitest";

import { createRelay } from "src/createRelay";
import { createWebApi } from "src/createWebApi";
import { perk as real } from "src/perk";

const create = () => {
  const { perk, customer } = createTestPerk(real);

  const { handle, exportPhoto } = createWebApi({
    perk,
    relay: createRelay({ perk, store: memory() }),
    getUser: async (request) => request.headers.get("user"),
  });

  const ask = (user: string | null, path = "https://lumen.test/export") =>
    new Request(path, user === null ? {} : { headers: { user } });

  return { customer, handle, exportPhoto, ask };
};

test("a handler without a framework lets in whoever has the plan", async () => {
  const { customer, exportPhoto, ask } = create();

  await customer("ada").buy("studio", { at: "web" });
  await customer("grace").buy("pro", { at: "web" });

  const [ada, grace, nobody] = await Promise.all(
    ["ada", "grace", null].map((user) => exportPhoto(ask(user))),
  );

  expect(ada?.status).toBe(200);
  expect(grace?.status).toBe(402);
  expect(await grace?.json()).toMatchObject({ plans: ["studio"] });
  expect(nobody?.status).toBe(401);
});

test("the app reads its entitlements below any path of yours", async () => {
  const { customer, handle, ask } = create();

  await customer("ada").buy("pro", { at: "web" });

  const response = await handle(
    ask("ada", "https://lumen.test/api/perk/entitlements"),
  );

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    identity: { id: "ada" },
    entitlements: { filters: { access: "granted" } },
  });
});
