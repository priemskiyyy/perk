import type { AdapterEvidence, EntitlementAccess } from "@priemskiyyy/perk";

import { isRecord } from "src/utils/internal/isRecord";

type Check = { path: string; isRight: boolean; needs: string };

const ACCESSES: Readonly<Record<EntitlementAccess, true>> = {
  granted: true,
  denied: true,
  unknown: true,
};

const SOURCES: Readonly<Record<AdapterEvidence["source"], true>> = {
  cache: true,
  network: true,
  device: true,
  unknown: true,
};

const INTEGRITIES: Readonly<Record<AdapterEvidence["integrity"], true>> = {
  verified: true,
  unverified: true,
  failed: true,
  unknown: true,
};

const TIME = "a number or null";

const toFields = (value: unknown) => (isRecord(value) ? value : {});

const isKeyOf = (table: object, value: unknown) =>
  typeof value === "string" && Object.hasOwn(table, value);

const isTime = (value: unknown) => value === null || typeof value === "number";

const isMissingOrTime = (value: unknown) =>
  value === undefined || isTime(value);

const listEntitlementChecks = (path: string, value: unknown): Check[] => {
  const { access, recheckAt, until, limit } = toFields(value);

  return [
    {
      path: `${path}.access`,
      isRight: isKeyOf(ACCESSES, access),
      needs: "granted, denied or unknown",
    },
    {
      path: `${path}.recheckAt`,
      isRight: isMissingOrTime(recheckAt),
      needs: TIME,
    },
    { path: `${path}.until`, isRight: isMissingOrTime(until), needs: TIME },
    {
      path: `${path}.limit`,
      isRight: limit === "unlimited" || isMissingOrTime(limit),
      needs: 'a number, "unlimited" or null',
    },
  ];
};

const listEvidenceChecks = (value: unknown): Check[] => {
  const { source, issuedAt, revalidatedAt, integrity } = toFields(value);

  return [
    {
      path: "evidence.source",
      isRight: isKeyOf(SOURCES, source),
      needs: "cache, network, device or unknown",
    },
    { path: "evidence.issuedAt", isRight: isTime(issuedAt), needs: TIME },
    {
      path: "evidence.revalidatedAt",
      isRight: isTime(revalidatedAt),
      needs: TIME,
    },
    {
      path: "evidence.integrity",
      isRight: isKeyOf(INTEGRITIES, integrity),
      needs: "verified, unverified, failed or unknown",
    },
  ];
};

export const findSnapshotProblem = (value: unknown) => {
  const { identity, entitlements, evidence } = toFields(value);
  const { id, key } = toFields(identity);

  const checks: Check[] = [
    {
      path: "identity.id",
      isRight: id === null || typeof id === "string",
      needs: "a text or null",
    },
    { path: "identity.key", isRight: typeof key === "string", needs: "a text" },
    {
      path: "entitlements",
      isRight: isRecord(entitlements),
      needs: "an object",
    },
    ...Object.entries(toFields(entitlements)).flatMap(([name, one]) =>
      listEntitlementChecks(`entitlements.${name}`, one),
    ),
    ...(evidence === undefined ? [] : listEvidenceChecks(evidence)),
  ];

  const problem = checks.find(({ isRight }) => !isRight);

  return problem === undefined
    ? null
    : `\`${problem.path}\` has to be ${problem.needs}`;
};
