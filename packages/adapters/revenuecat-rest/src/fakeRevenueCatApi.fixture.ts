import type { RevenueCatActiveEntitlement } from "src/types/RevenueCatActiveEntitlement";

type FakeEntitlement = {
  object: "entitlement";
  project_id: string;
  id: string;
  lookup_key: string;
  display_name: string;
};

type FakeActiveEntitlement = RevenueCatActiveEntitlement & {
  object: "customer.active_entitlement";
};

export type FakeRequest = {
  url: URL;
  authorization: string | null;
  signal: AbortSignal | null | undefined;
};

const PROJECT = "proj1ab2c3d4";
const KEY = "sk_fake_secret";

const getUrl = (input: RequestInfo | URL) => {
  if (input instanceof Request) {
    return new URL(input.url);
  }

  return new URL(input);
};

const getPage = <TItem>(
  url: URL,
  items: TItem[],
  getId: (item: TItem) => string,
  size: number,
) => {
  const after = url.searchParams.get("starting_after");

  const start =
    after === null ? 0 : items.findIndex((item) => getId(item) === after) + 1;

  const limit = Math.min(Number(url.searchParams.get("limit") ?? 20), size);
  const page = items.slice(start, start + limit);
  const last = page.at(-1);
  const more = start + limit < items.length && last !== undefined;

  return Response.json({
    object: "list",
    items: page,
    next_page: more ? `${url.pathname}?starting_after=${getId(last)}` : null,
    url: url.pathname,
  });
};

const getMissing = (message: string) =>
  Response.json(
    {
      type: "resource_missing",
      message,
      retryable: false,
      doc_url: "https://errors.rev.cat/resource-missing",
    },
    { status: 404 },
  );

export const fakeRevenueCatApi = ({ pageSize = 100 } = {}) => {
  const state = {
    project: PROJECT,
    key: KEY,
    entitlements: new Array<FakeEntitlement>(),
    customers: new Map<string, FakeActiveEntitlement[]>(),
  };

  const requests: FakeRequest[] = [];

  const define = (lookupKey: string) => {
    const id = `entl_${lookupKey}`;

    state.entitlements.push({
      object: "entitlement",
      project_id: PROJECT,
      id,
      lookup_key: lookupKey,
      display_name: lookupKey,
    });

    return id;
  };

  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = getUrl(input);
    const authorization = new Headers(init?.headers).get("authorization");

    requests.push({ url, authorization, signal: init?.signal });

    if (authorization !== `Bearer ${state.key}`) {
      return Response.json(
        {
          type: "authentication_error",
          message: "Invalid API key.",
          retryable: false,
        },
        { status: 401 },
      );
    }

    const [, version, projects, project, resource, customer, list] =
      url.pathname.split("/");

    if (
      version !== "v2" ||
      projects !== "projects" ||
      project !== state.project
    ) {
      return getMissing("Project not found.");
    }

    if (resource === "entitlements" && customer === undefined) {
      return getPage(url, state.entitlements, ({ id }) => id, pageSize);
    }

    const active =
      customer === undefined
        ? undefined
        : state.customers.get(decodeURIComponent(customer));

    if (resource !== "customers" || list !== "active_entitlements") {
      return getMissing("Not found.");
    }

    if (active === undefined) {
      return getMissing("Customer not found.");
    }

    return getPage(
      url,
      active,
      ({ entitlement_id }) => entitlement_id,
      pageSize,
    );
  };

  return {
    state,
    requests,
    fetch,
    define,
    grant: (
      customer: string,
      lookupKey: string,
      expiresAt: number | null = null,
    ) => {
      const id =
        state.entitlements.find(({ lookup_key }) => lookup_key === lookupKey)
          ?.id ?? define(lookupKey);

      const active = state.customers.get(customer) ?? [];

      active.push({
        object: "customer.active_entitlement",
        entitlement_id: id,
        expires_at: expiresAt,
      });
      state.customers.set(customer, active);
    },
    addCustomer: (customer: string) => {
      state.customers.set(customer, state.customers.get(customer) ?? []);
    },
  };
};
