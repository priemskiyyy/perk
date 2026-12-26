import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseSnapshot } from "@priemskiyyy/perk-http";
import { memory } from "@priemskiyyy/perk-server";
import { createPlayground } from "@priemskiyyy/perk-server/play";
import { memory as createClock } from "@priemskiyyy/relay/testing";
import { describe, expect, onTestFinished, test } from "vitest";

import { createApi } from "src/createApi";
import { createNews } from "src/createNews";
import { createRelay } from "src/createRelay";
import { createWorker } from "src/createWorker";
import { perk as real } from "src/perk";
import type { PersonId } from "src/types/PersonId";

const start = () => {
  const folder = mkdtempSync(path.join(tmpdir(), "lumen-"));

  onTestFinished(() => {
    rmSync(folder, { recursive: true });
  });

  const letters: string[] = [];
  const news = createNews();

  const { perk, customer } = createPlayground(real.with({ store: memory() }), {
    file: path.join(folder, "shops.json"),
    fetch: async (input): Promise<Response> => {
      const response = await api.request(new Request(input));

      await worker.drain();

      return response;
    },
  });

  const relay = createRelay({ perk, store: createClock() });
  const api = createApi({ perk, relay, news });

  const worker = createWorker(relay, {
    news,
    mail: {
      send: async ({ to, subject }) => {
        letters.push(`${to}: ${subject}`);
      },
    },
  });

  const signIn = (user: PersonId) => {
    const headers = { cookie: `user=${user}` };

    return {
      get: (address: string) => api.request(address, { headers }),
      post: (address: string) =>
        api.request(address, { method: "POST", headers }),
    };
  };

  return { api, customer, signIn, letters };
};

describe("the server of Lumen", () => {
  test("the fourth album needs a plan, and the server says which", async () => {
    const { signIn, customer } = start();
    const ada = signIn("ada");

    for (let count = 1; count <= 3; count += 1) {
      expect((await ada.post("/api/albums")).status).toBe(201);
    }

    const refused = await ada.post("/api/albums");

    expect(refused.status).toBe(402);
    expect(await refused.json()).toEqual({
      code: "LIMIT_REACHED",
      feature: "albums",
      limit: 3,
      used: 3,
      plans: ["pro", "studio"],
    });

    await customer("ada").buy("pro", { at: "phone" });
    expect((await ada.post("/api/albums")).status).toBe(201);
  });

  test("a plan of the team is for everybody in there, and one letter", async () => {
    const { signIn, customer, letters } = start();

    await customer({ type: "team", id: "darkroom" }).buy("studio", {
      at: "web",
    });

    for (const person of [signIn("ada"), signIn("grace")]) {
      expect((await person.post("/api/exports")).status).toBe(200);
    }

    expect(letters).toEqual(["darkroom: Welcome"]);
  });

  test("a plan that moved to somebody else is over without a letter", async () => {
    const { customer, letters } = start();
    const ada = customer("ada");

    await ada.buy("studio", { at: "web" });
    await ada.subscription.transferTo("grace");

    expect(letters).toEqual(["ada: Welcome", "grace: Welcome"]);
  });

  test("the app can read what the server says", async () => {
    const { signIn, customer } = start();

    await customer("ada").buy("pro", { at: "web" });

    const response = await signIn("ada").get("/perk/entitlements");

    expect(parseSnapshot(await response.json())).toMatchObject({
      identity: { id: "ada" },
      entitlements: { filters: { access: "granted" }, albums: { limit: 50 } },
    });
  });

  test("whoever is not signed in is asked to", async () => {
    const { api } = start();

    expect((await api.request("/perk/entitlements")).status).toBe(401);
    expect(
      (await api.request("/api/session/eve", { method: "POST" })).status,
    ).toBe(404);
  });

  test("the checkout sells nothing twice", async () => {
    const { signIn, customer } = start();
    const ada = signIn("ada");
    const ask = async () => (await ada.post("/api/checkout/pro")).json();

    expect(await ask()).toMatchObject({ action: "pay" });
    await customer("ada").buy("pro", { at: "phone" });
    expect(await ask()).toMatchObject({ action: "manage" });
  });
});
