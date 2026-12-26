import { Buffer } from "node:buffer";
import { createHmac } from "node:crypto";
import { Relay } from "@priemskiyyy/relay";
import { memory as createClock } from "@priemskiyyy/relay/testing";
import { webhooks } from "@polar-sh/sdk/2026-10";
import { Paddle } from "@paddle/paddle-node-sdk";
import { basicAuthValidator } from "chargebee";
import { parseWebhookEvent, verifyWebhookSignature } from "creem/webhooks";
import DodoPayments from "dodopayments";
import Stripe from "stripe";
import { describe, expect, test } from "vitest";

import { chargebee } from "src/adapters/chargebee";
import { creem } from "src/adapters/creem";
import { dodopayments } from "src/adapters/dodopayments";
import { createFakeAdapters } from "src/adapters/fakeAdapters.fixture";
import {
  createFakeCustomers,
  fakeCustomers,
} from "src/adapters/fakeCustomers.fixture";
import { fakeNumbers } from "src/adapters/fakeLemonSqueezy.fixture";
import { lemonsqueezy } from "src/adapters/lemonsqueezy";
import { paddle } from "src/adapters/paddle";
import { polar } from "src/adapters/polar";
import { stripe } from "src/adapters/stripe";
import type { ServerAdapters } from "src/types/ServerAdapters";
import { SECOND } from "src/utils/constants/time";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

const SECRET = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";

const PLAIN = "pdl_ntfset_secret";

const toStamp = () => `${Math.floor(Date.now() / SECOND)}`;

const sign = (key: string | Buffer, text: string, as: "hex" | "base64") =>
  createHmac("sha256", key).update(text).digest(as);

const createStandardHeaders = (key: Buffer, body: string) => {
  const at = toStamp();

  return {
    "webhook-id": "msg_1",
    "webhook-timestamp": at,
    "webhook-signature": `v1,${sign(key, `msg_1.${at}.${body}`, "base64")}`,
  };
};

const send = async (
  shop: ServerAdapters<"premium">[string],
  { body, headers }: { body: string; headers: Record<string, string> },
) => {
  const perk = new PerkServer({
    schema: {},
    plans: { free: {}, premium: {} },
    store: memory(),
    adapters: { shop },
  });

  const relay = new Relay({ store: createClock(), jobs: { perk: perk.jobs } });

  const response = await relay.jobs.perk.shop(
    new Request("http://localhost/", { method: "POST", body, headers }),
  );

  return response.status;
};

describe("a webhook of Polar", () => {
  const { shops } = createFakeAdapters();

  const body = JSON.stringify({
    type: "customer.state_changed",
    timestamp: new Date().toISOString(),
    data: { external_id: "ada" },
  });

  const receive = (secret: string, headers: Record<string, string>) =>
    send(
      polar({
        sdk: shops.polar.client,
        webhook: { secrets: [secret] },
        plans: { premium: { benefit: "ben_1", products: ["prod_1"] } },
      }),
      { body, headers },
    );

  test.each([
    ["every sign of the secret", SECRET, Buffer.from(SECRET)],
    [
      "what stands behind whsec_",
      SECRET,
      Buffer.from(SECRET.slice("whsec_".length), "base64"),
    ],
    [
      "a secret that is no base64",
      "polar_whs_c2VjcmV0",
      Buffer.from("polar_whs_c2VjcmV0"),
    ],
  ])("signed with %s, as their own code takes it", async (_, secret, key) => {
    const headers = createStandardHeaders(key, body);

    await expect(
      webhooks.validateEvent(body, headers, secret),
    ).resolves.toMatchObject({ type: "customer.state_changed" });
    expect(await receive(secret, headers)).toBe(200);
  });

  test("signed with another secret", async () => {
    const headers = createStandardHeaders(Buffer.from("whsec_another"), body);

    await expect(webhooks.validateEvent(body, headers, SECRET)).rejects.toThrow(
      "No matching signature",
    );
    expect(await receive(SECRET, headers)).toBe(401);
  });

  test("an empty secret is refused at the start", async () => {
    const headers = createStandardHeaders(Buffer.from(""), body);

    await expect(receive("", headers)).rejects.toThrow("is empty or too short");
  });
});

describe("a webhook of Stripe", () => {
  const { shops } = createFakeAdapters();

  const body = JSON.stringify({
    id: "evt_1",
    object: "event",
    created: Math.floor(Date.now() / SECOND),
    type: "customer.subscription.updated",
    data: { object: { customer: "cus_ada" } },
  });

  test.each([
    [SECRET, 200],
    ["whsec_another", 401],
  ])("signed by their own code with %s", async (secret, status) => {
    const shop = stripe({
      sdk: shops.stripe.client,
      webhook: { secrets: [SECRET] },
      customers: fakeCustomers,
      plans: { premium: { products: ["prod_1"] } },
    });

    const signature = await Stripe.webhooks.generateTestHeaderStringAsync({
      payload: body,
      secret,
    });

    expect(
      await send(shop, { body, headers: { "stripe-signature": signature } }),
    ).toBe(status);
  });
});

const BEHIND = Buffer.from(SECRET.slice("whsec_".length), "base64");
const plans = { premium: { products: ["prod_1"] } };

describe("a webhook of Paddle", () => {
  const { shops } = createFakeAdapters();

  const body = JSON.stringify({
    event_id: "evt_1",
    event_type: "subscription.updated",
    occurred_at: new Date().toISOString(),
    data: { id: "sub_1", customer_id: "ctm_ada" },
  });

  test.each([
    [PLAIN, 200],
    ["pdl_ntfset_another", 401],
  ])("signed with %s, as their own code takes it", async (secret, status) => {
    const at = toStamp();
    const signature = `ts=${at};h1=${sign(secret, `${at}:${body}`, "hex")}`;

    await expect(
      new Paddle("key").webhooks.isSignatureValid(body, PLAIN, signature),
    ).resolves.toBe(status === 200);
    expect(
      await send(
        paddle({
          sdk: shops.paddle.client,
          webhook: { secrets: [PLAIN] },
          customers: createFakeCustomers("ctm_"),
          plans,
        }),
        { body, headers: { "paddle-signature": signature } },
      ),
    ).toBe(status);
  });
});

describe("a webhook of Dodo Payments", () => {
  const { shops } = createFakeAdapters();
  const their = new DodoPayments({ bearerToken: "key", webhookKey: SECRET });

  const body = JSON.stringify({
    business_id: "bus_1",
    type: "subscription.renewed",
    timestamp: new Date().toISOString(),
    data: { customer: { customer_id: "cus_ada" } },
  });

  const receive = (headers: Record<string, string>) =>
    send(
      dodopayments({
        sdk: shops.dodopayments.client,
        webhook: { secrets: [SECRET] },
        customers: fakeCustomers,
        plans,
      }),
      { body, headers },
    );

  test("signed with the secret, as their own code takes it", async () => {
    const headers = createStandardHeaders(BEHIND, body);

    expect(their.webhooks.unwrap(body, { headers })).toMatchObject({
      type: "subscription.renewed",
    });
    expect(await receive(headers)).toBe(200);
  });

  test("signed with another secret", async () => {
    const headers = createStandardHeaders(Buffer.from("another"), body);

    expect(() => their.webhooks.unwrap(body, { headers })).toThrow(
      "No matching signature",
    );
    expect(await receive(headers)).toBe(401);
  });
});

describe("a webhook of Creem", () => {
  const { shops } = createFakeAdapters();

  const createBody = (event: object) =>
    JSON.stringify({ id: "evt_1", created_at: Date.now(), ...event });

  const subscription = { customer: { id: "cust_ada" } };

  const body = createBody({
    eventType: "subscription.paid",
    object: subscription,
  });

  const receive = (
    secret: string,
    sent: { body: string; headers: Record<string, string> },
  ) =>
    send(
      creem({
        sdk: shops.creem.client,
        webhook: { secrets: [secret] },
        customers: createFakeCustomers("cust_"),
        plans,
      }),
      sent,
    );

  test.each([
    [
      "the headers of Standard Webhooks",
      SECRET,
      createStandardHeaders(BEHIND, body),
    ],
    [
      "their own header",
      SECRET,
      { "creem-signature": sign(SECRET, body, "hex") },
    ],
    [
      "their own header, and a secret that is no base64",
      "a secret!",
      { "creem-signature": sign("a secret!", body, "hex") },
    ],
  ])("signed in %s", async (_, secret, headers) => {
    await expect(
      verifyWebhookSignature(body, headers, secret),
    ).resolves.toBeUndefined();
    expect(await receive(secret, { body, headers })).toBe(200);
  });

  test.each([
    [
      "the headers of Standard Webhooks",
      createStandardHeaders(Buffer.from("another"), body),
    ],
    ["their own header", { "creem-signature": sign("another", body, "hex") }],
    [
      "both, and only the older one is right",
      {
        ...createStandardHeaders(Buffer.from("another"), body),
        "creem-signature": sign(SECRET, body, "hex"),
      },
    ],
    ["nothing", {}],
  ])("signed with another secret in %s", async (_, headers) => {
    await expect(verifyWebhookSignature(body, headers, SECRET)).rejects.toThrow(
      "webhook signature",
    );
    expect(await receive(SECRET, { body, headers })).toBe(401);
  });

  test("a secret that is no base64 signs no Standard Webhook", async () => {
    const headers = createStandardHeaders(BEHIND, body);

    expect(await receive("a secret!", { body, headers })).toBe(401);
  });

  test("the other names that their own code reads", async () => {
    const other = createBody({ type: "subscription.paid", data: subscription });
    const headers = { "creem-signature": sign(SECRET, other, "hex") };

    expect(parseWebhookEvent(other)).toMatchObject({
      type: "subscription.paid",
      data: subscription,
    });
    expect(await receive(SECRET, { body: other, headers })).toBe(200);

    const { sender } = createFakeAdapters().adapters.creem;

    expect(
      sender.spec.read({
        json: JSON.parse(other),
        headers: new Headers(),
      }),
    ).toMatchObject([{ type: "subscription.paid", data: subscription }]);
  });
});

describe("a webhook of Lemon Squeezy", () => {
  const { shops } = createFakeAdapters();

  const body = JSON.stringify({
    meta: { event_name: "subscription_updated", custom_data: {} },
    data: { type: "subscriptions", id: "1", attributes: { customer_id: 1815 } },
  });

  test.each([
    ["the secret", 200],
    ["another", 401],
  ])("signed with %s", async (secret, status) => {
    expect(
      await send(
        lemonsqueezy({
          apiKey: "key",
          webhook: { secrets: ["the secret"] },
          customers: fakeNumbers,
          plans: { premium: { variants: ["101"] } },
          fetch: shops.lemonsqueezy.client,
        }),
        { body, headers: { "x-signature": sign(secret, body, "hex") } },
      ),
    ).toBe(status);
  });
});

describe("a webhook of Chargebee", () => {
  const { shops } = createFakeAdapters();
  const login = "perk:a löng password";

  const body = JSON.stringify({
    id: "ev_1",
    occurred_at: Math.floor(Date.now() / SECOND),
    event_type: "subscription_changed",
    content: { customer: { id: "ada" } },
  });

  const receive = (headers: Record<string, string>) =>
    send(
      chargebee({
        sdk: shops.chargebee.client,
        webhook: { secrets: [login] },
        plans: { premium: { prices: ["month"] } },
      }),
      { body, headers },
    );

  const validate = basicAuthValidator(
    (user, password) => `${user}:${password}` === login,
  );

  test("with the user and the password, as their own code takes it", async () => {
    const headers = {
      authorization: `Basic ${Buffer.from(login).toString("base64")}`,
    };

    await expect(validate(headers)).resolves.toBeUndefined();
    expect(await receive(headers)).toBe(200);
  });

  test.each([
    [{ authorization: `Basic ${Buffer.from("perk:x").toString("base64")}` }],
    [{ authorization: `Basic ${login}`.replace("ö", "o") }],
    [{}],
  ])("with %o", async (headers) => {
    await expect(validate(headers)).rejects.toThrow();
    expect(await receive(headers)).toBe(401);
  });

  test("a secret without a user is told at the start", () => {
    expect(
      () =>
        new PerkServer({
          schema: {},
          plans: { free: {}, premium: {} },
          store: memory(),
          adapters: {
            shop: chargebee({
              sdk: shops.chargebee.client,
              webhook: { secrets: ["a long password"] },
              plans: { premium: { prices: ["month"] } },
            }),
          },
        }),
    ).toThrow("is no user and password, as in user:password");
  });
});
