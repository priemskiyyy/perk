import { PerkError } from "@priemskiyyy/perk";

import type { ClerkClaims } from "src/types/ClerkClaims";

const decode = (part: string) => {
  const base64 = part.replaceAll("-", "+").replaceAll("_", "/");

  const bytes = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));

  return decodeURIComponent(
    Array.from(
      bytes,
      (byte) => `%${byte.charCodeAt(0).toString(16).padStart(2, "0")}`,
    ).join(""),
  );
};

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null;

const isMaybeText = (value: unknown) =>
  value === undefined || typeof value === "string";

const isClaims = (value: unknown): value is ClerkClaims => {
  if (!isRecord(value)) {
    return false;
  }

  const { sub, iat, exp, v, sts, pla, fea, o } = value;

  return (
    typeof sub === "string" &&
    typeof iat === "number" &&
    typeof exp === "number" &&
    (v === undefined || typeof v === "number") &&
    [sts, pla, fea].every(isMaybeText) &&
    (o === undefined || (isRecord(o) && typeof o.id === "string"))
  );
};

const parseToken = (token: string): unknown => {
  const [, payload = ""] = token.split(".");

  try {
    const claims: unknown = JSON.parse(decode(payload));

    return claims;
  } catch {
    return null;
  }
};

export const readClaims = (token: string): ClerkClaims => {
  const claims = parseToken(token);

  if (!isClaims(claims)) {
    throw new PerkError({
      code: "READ_FAILED",
      message: "The session token of Clerk holds no claims that Perk can read.",
    });
  }

  return claims;
};
