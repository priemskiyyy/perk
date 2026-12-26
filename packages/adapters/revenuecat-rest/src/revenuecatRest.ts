import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type { AdapterSnapshot, EntitlementAdapter } from "@priemskiyyy/perk";

import type { RevenueCatActiveEntitlement } from "src/types/RevenueCatActiveEntitlement";
import type { RevenueCatEntitlement } from "src/types/RevenueCatEntitlement";
import type { RevenueCatRestAdapterOptions } from "src/types/RevenueCatRestAdapterOptions";
import { PAGE_SIZE, REVENUECAT_API_ORIGIN } from "src/utils/constants/api";

type ApiRequest = {
  key: string;
  fetch: typeof fetch;
  signal: AbortSignal;
};

type List<TItem> = {
  name: string;
  url: URL;
  isItem: (item: unknown) => item is TItem;
};

const isEntitlement = (item: unknown): item is RevenueCatEntitlement =>
  typeof item === "object" &&
  item !== null &&
  "id" in item &&
  typeof item.id === "string" &&
  "lookup_key" in item &&
  typeof item.lookup_key === "string";

const isActiveEntitlement = (
  item: unknown,
): item is RevenueCatActiveEntitlement =>
  typeof item === "object" &&
  item !== null &&
  "entitlement_id" in item &&
  typeof item.entitlement_id === "string" &&
  "expires_at" in item &&
  (item.expires_at === null || Number.isFinite(item.expires_at));

const isPage = (
  body: unknown,
): body is { items: unknown[]; next_page?: string | null } =>
  typeof body === "object" &&
  body !== null &&
  "items" in body &&
  Array.isArray(body.items) &&
  (!("next_page" in body) ||
    body.next_page === null ||
    typeof body.next_page === "string");

const isApiError = (body: unknown): body is { type: string; message: string } =>
  typeof body === "object" &&
  body !== null &&
  "type" in body &&
  typeof body.type === "string" &&
  "message" in body &&
  typeof body.message === "string";

const getListUrl = (path: string) => {
  const url = new URL(path, REVENUECAT_API_ORIGIN);

  if (url.origin !== REVENUECAT_API_ORIGIN) {
    throw new PerkError({
      code: "READ_FAILED",
      message:
        "RevenueCat's next page points outside its API, so the key was not sent there.",
    });
  }

  url.searchParams.set("limit", `${PAGE_SIZE}`);

  return url;
};

const getStatusError = (status: number, body: unknown) => {
  if (!isApiError(body)) {
    return new PerkError({
      code: "READ_FAILED",
      message: `RevenueCat answered with status ${status}.`,
    });
  }

  return new PerkError({
    code: "READ_FAILED",
    message: `RevenueCat answered with status ${status}, ${body.type}: ${body.message}`,
  });
};

const readBody = async (response: Response) => {
  try {
    const body: unknown = await response.json();

    return body;
  } catch (cause) {
    throw new PerkError({
      code: "READ_FAILED",
      message: `RevenueCat answered with status ${response.status} and a body that is not JSON.`,
      cause,
    });
  }
};

const getItems = async <TItem>(
  { name, url, isItem }: List<TItem>,
  { key, fetch, signal }: ApiRequest,
): Promise<TItem[] | null> => {
  const items: TItem[] = [];
  const visited = new Set<string>();

  let next: URL | null = url;

  while (next !== null) {
    if (visited.has(next.href)) {
      throw new PerkError({
        code: "READ_FAILED",
        message: `RevenueCat's list of ${name} came back to a page it had already sent.`,
      });
    }

    visited.add(next.href);

    const response = await fetch(next, {
      headers: { authorization: `Bearer ${key}` },
      signal,
    });

    const body = await readBody(response);

    if (
      response.status === 404 &&
      isApiError(body) &&
      body.type === "resource_missing"
    ) {
      return null;
    }

    if (!response.ok) {
      throw getStatusError(response.status, body);
    }

    if (!isPage(body) || !body.items.every(isItem)) {
      throw new PerkError({
        code: "READ_FAILED",
        message: `RevenueCat's list of ${name} is malformed.`,
      });
    }

    items.push(...body.items);
    next =
      body.next_page === null || body.next_page === undefined
        ? null
        : getListUrl(body.next_page);
  }

  return items;
};

const getAdapterSnapshot = ({
  customer,
  entitlements,
  active,
  revalidatedAt,
}: {
  customer: string;
  entitlements: readonly RevenueCatEntitlement[];
  active: readonly RevenueCatActiveEntitlement[];
  revalidatedAt: number;
}): AdapterSnapshot<
  readonly RevenueCatActiveEntitlement[],
  RevenueCatActiveEntitlement
> => {
  const lookupKeys = new Map(
    entitlements.map(({ id, lookup_key }) => [id, lookup_key]),
  );

  const activeByKey = new Map(
    active.flatMap((item): [string, RevenueCatActiveEntitlement][] => {
      const key = lookupKeys.get(item.entitlement_id);

      return key === undefined ? [] : [[key, item]];
    }),
  );

  const listedKeys = new Set(lookupKeys.values());

  const unnamed = active.some(
    ({ entitlement_id }) => !lookupKeys.has(entitlement_id),
  );

  return {
    identity: { id: customer, key: customer },
    native: active,
    entitlement: (key) => {
      const item = activeByKey.get(key);

      if (item !== undefined) {
        return { access: "granted", native: item, recheckAt: item.expires_at };
      }

      if (unnamed && !listedKeys.has(key)) {
        return { access: "unknown", native: null, recheckAt: null };
      }

      return { access: "denied", native: null, recheckAt: null };
    },
    evidence: {
      source: "network",
      issuedAt: null,
      revalidatedAt,
      integrity: "unknown",
    },
  };
};

/**
 * RevenueCat's REST API v2 as Perk's entitlement authority on a server, for
 * one customer, with a secret key. Every read lists the project's
 * entitlements, to name them by lookup key, and then the customer's active
 * entitlements: an entitlement is granted while RevenueCat lists it active.
 * A customer RevenueCat has never seen is denied everything; a project it
 * does not have fails the read. The subject is fixed, so create one Perk per
 * request and dispose it after.
 *
 * @example
 * ```ts
 * const perk = new Perk({
 *   adapter: revenuecatRest({
 *     project: { id: REVENUECAT_PROJECT_ID, key: process.env.REVENUECAT_SECRET_KEY },
 *     customer: user.id,
 *   }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const revenuecatRest = ({
  project,
  customer,
  fetch = globalThis.fetch,
}: RevenueCatRestAdapterOptions): EntitlementAdapter<
  null,
  readonly RevenueCatActiveEntitlement[],
  RevenueCatActiveEntitlement
> => {
  if (project.id === "" || project.key === "" || customer === "") {
    throw new PerkError({
      code: "INVALID_CONFIGURATION",
      message:
        "RevenueCat needs a nonempty project id, secret key and customer.",
    });
  }

  const path = `/v2/projects/${encodeURIComponent(project.id)}`;

  return createEntitlementAdapter({
    name: "revenuecat-rest",
    open: ({ now }) => ({
      native: null,
      read: async ({ signal }) => {
        const request = { key: project.key, fetch, signal };

        const entitlements = await getItems(
          {
            name: "entitlements",
            url: getListUrl(`${path}/entitlements`),
            isItem: isEntitlement,
          },
          request,
        );

        if (entitlements === null) {
          throw new PerkError({
            code: "READ_FAILED",
            message:
              "RevenueCat has no such project, or the key cannot read it.",
          });
        }

        const active = await getItems(
          {
            name: "active entitlements",
            url: getListUrl(
              `${path}/customers/${encodeURIComponent(customer)}/active_entitlements`,
            ),
            isItem: isActiveEntitlement,
          },
          request,
        );

        return getAdapterSnapshot({
          customer,
          entitlements,
          active: active ?? [],
          revalidatedAt: now(),
        });
      },
      dispose: () => {},
    }),
  });
};
