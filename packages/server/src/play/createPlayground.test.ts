import { once } from "node:events";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { Relay } from "@priemskiyyy/relay";
import { memory as createClock } from "@priemskiyyy/relay/testing";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";

import { hono } from "src/hono/hono";
import { createPlayground } from "src/play/createPlayground";
import { perk } from "src/shop.fixture";
import type { PlaygroundOptions } from "src/types/PlaygroundOptions";
import { memory } from "src/utils/memory";

const createFile = () => {
  const folder = mkdtempSync(path.join(tmpdir(), "perk-play-"));

  onTestFinished(() => {
    rmSync(folder, { recursive: true });
  });

  return path.join(folder, "deep", "shops.json");
};

const getAddress = (server: Server) => {
  const address = server.address();

  if (address === null || typeof address === "string") {
    throw new Error("The server does not listen.");
  }

  return address;
};

const open = (options: PlaygroundOptions) =>
  createPlayground(perk.with({ store: memory() }), options);

const start = (file = createFile()) => {
  const { perk: server } = open({ file });
  const changes: string[] = [];

  const relay = new Relay({
    store: createClock(),
    jobs: { perk: server.jobs },
  });

  const worker = relay.worker({
    perk: {
      changed: async ({ plan, kind }) => {
        changes.push(`${plan} ${kind}`);
      },
    },
  });

  const { routes } = hono({
    perk: server,
    jobs: relay.jobs.perk,
    owners: () => [{ type: "user", id: "ada" }],
  });

  const asked: string[] = [];

  const { customer } = open({
    file,
    fetch: async (input) => {
      const request = new Request(input);
      const { origin, pathname } = new URL(request.url);

      asked.push(`${origin}${pathname}`);

      const response = await routes.request(
        pathname.replace(/^\/perk/, ""),
        request,
      );

      await worker.drain();

      return response;
    },
  });

  return {
    file,
    customer,
    asked,
    changes,
    check: async (id = "ada") => {
      const { access } = await server
        .for({ type: "user", id })
        .check("allQuotes");

      return access;
    },
  };
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("createPlayground", () => {
  test("whatever happens in one process, the server in the other one hears and believes it", async () => {
    const { customer, asked, changes, check } = start();
    const ada = customer("ada");

    expect(await check()).toBe("denied");

    await ada.buy("premium", { at: "web" });
    expect(await check()).toBe("granted");

    await ada.payment.fail();
    expect(await check()).toBe("granted");

    await ada.payment.giveUp();
    expect(await check()).toBe("denied");
    expect(await check("bob")).toBe("denied");

    expect(changes).toEqual([
      "premium opened",
      "premium trouble",
      "premium closed",
    ]);
    expect(asked).toEqual(
      Array.from(
        { length: 3 },
        () => "http://localhost:3000/perk/webhooks/web",
      ),
    );
  });

  test("one person buys two things at one shop, and loses one of them", async () => {
    const { customer } = start();
    const ada = customer("ada");

    await ada.buy("premium", { at: "web" });
    await ada.buy("studio", { at: "web", by: "family" });

    const { plans } = await ada.refresh();

    expect(plans.map(({ plan }) => plan)).toEqual(["studio", "premium"]);
  });

  test("she who plays sees it, too, and a team buys like anybody else", async () => {
    const { customer } = start();
    const team = customer({ type: "team", id: "1" });

    await team.buy("studio", { at: "web", every: null });

    expect(await team.check("export")).toMatchObject({ access: "granted" });
    expect(await customer("ada").check("export")).toMatchObject({
      access: "denied",
    });
  });

  test("a purchase renews by itself, and one that was canceled ends", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-01") });

    const { customer } = start();

    await customer("ada").buy("premium", { at: "web" });
    await customer("bob").buy("premium", { at: "web" });
    await customer("bob").subscription.cancel();

    vi.setSystemTime(new Date("2026-04-15"));

    const later = async (id: string) =>
      (await customer(id).refresh()).features.allQuotes;

    expect(await later("ada")).toMatchObject({
      access: "granted",
      from: { ends: { at: new Date("2026-05-01"), then: "renews" } },
    });
    expect(await later("bob")).toMatchObject({
      access: "denied",
      was: { because: "ended" },
    });

    await customer("ada").subscription.cancel();
    expect(await later("ada")).toMatchObject({
      from: { ends: { at: new Date("2026-05-01"), then: "closes" } },
    });
  });

  test("no server: it says so, and it happened all the same", async () => {
    const file = createFile();

    const { customer } = open({
      file,
      fetch: async () => {
        throw new TypeError("fetch failed");
      },
    });

    await expect(customer("ada").buy("premium", { at: "web" })).rejects.toThrow(
      "Does your server run?",
    );
    expect(await customer("ada").check("allQuotes")).toMatchObject({
      access: "granted",
    });
  });

  test("a server that refuses the webhook is no success", async () => {
    const { customer } = open({
      file: createFile(),
      fetch: async () => new Response(null, { status: 401 }),
    });

    await expect(customer("ada").buy("premium", { at: "web" })).rejects.toThrow(
      "with 401",
    );
  });

  test("a redirect does not carry the webhook to another machine", async () => {
    const heard: (string | undefined)[] = [];

    const other = createServer((request, response) => {
      heard.push(request.url);
      response.end();
    });

    const mine = createServer((_, response) => {
      const { port } = getAddress(other);

      response.writeHead(307, { location: `http://127.0.0.1:${port}/other` });
      response.end();
    });

    onTestFinished(() => {
      other.close();
      mine.close();
    });

    await Promise.all(
      [other, mine].map((server) => once(server.listen(0), "listening")),
    );

    const { customer } = open({
      file: createFile(),
      webhooks: `http://127.0.0.1:${getAddress(mine).port}`,
    });

    await expect(customer("ada").buy("premium", { at: "web" })).rejects.toThrow(
      "with 307",
    );
    expect(heard).toEqual([]);
  });

  test.each([
    ["no JSON", "{ oh"],
    ["no shops", "[]"],
    ["a shop without owners", '{ "web": 5 }'],
    ["no list of purchases", '{ "web": { "user:ada": {} } }'],
    ["a purchase of nothing", '{ "web": { "user:ada": [{}] } }'],
    ["a purchase that is a number", '{ "web": { "user:ada": [5] } }'],
    ["one good shop", '{ "phone": {}, "web": 5 }'],
    ["one good owner", '{ "web": { "bob": [], "ada": {} } }'],
    ["one good purchase", '{ "web": { "ada": [{ "plan": "premium" }, {}] } }'],
    ...[
      '"state": "lent"',
      '"by": "magic"',
      '"start": "once"',
      '"end": 5',
      '"every": 30',
      '"every": "30 days"',
      '"isLeaving": "yes"',
      '"isTest": 1',
    ].map((field) => [
      `a purchase with ${field}`,
      `{ "web": { "user:ada": [{ "plan": "premium", ${field} }] } }`,
    ]),
  ])(
    "a file with %s is an outage, and nobody loses anything",
    async (_, text) => {
      const { file, customer, check } = start();

      await customer("ada").buy("premium", { at: "web" });
      writeFileSync(file, text);

      expect(await check()).toBe("granted");
      await expect(customer("ada").payment.fail()).rejects.toThrow(
        `The playground cannot read ${file}. Repair it, or delete it and begin again`,
      );
    },
  );

  test("a file that somebody wrote says only what matters, and what is said of others stays", async () => {
    const { file, customer, check } = start();

    await customer("cleo").buy("premium", { at: "phone" });

    const shops: Record<string, object> = JSON.parse(
      readFileSync(file, "utf8"),
    );

    writeFileSync(
      file,
      JSON.stringify({
        ...shops,
        web: { ada: [{ plan: "premium" }], bob: [{ plan: "premium" }] },
      }),
    );

    expect(await check()).toBe("granted");

    await customer("ada").payment.giveUp();

    expect((await customer("ada").refresh()).features.allQuotes.access).toBe(
      "denied",
    );

    for (const id of ["bob", "cleo"]) {
      expect((await customer(id).refresh()).features.allQuotes.access).toBe(
        "granted",
      );
    }
  });

  test("to compare its plans with a real shop is no business of a playground", async () => {
    const { web } = open({ file: createFile() }).perk.options.adapters;

    await expect(web.check?.()).rejects.toThrow("This is a playground");
  });

  test("nothing is written until something happens", async () => {
    const { file, check } = start();

    await check();

    expect(existsSync(file)).toBe(false);
  });

  test("it does not open in production", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(() => open({ file: createFile() })).toThrow("production");
  });

  test.each([
    "https://api.example.com/perk/webhooks",
    "http://localhost.example.com/perk",
    "http://127.0.0.1.example.com",
    "http://10.0.0.1:3000",
    "ftp://localhost",
    "localhost:3000",
    "",
    "/perk/webhooks",
  ])("%s is another machine, and hears nothing", (webhooks) => {
    expect(() => open({ webhooks })).toThrow("only to this machine");
  });

  test.each([
    "http://localhost:3000/perk/webhooks/",
    "http://127.0.0.1",
    "http://[::1]:3000",
    "https://api.lumen.localhost",
  ])("%s is this machine", (webhooks) => {
    expect(open({ webhooks }).perk.options.schema).toBe(perk.options.schema);
  });
});
