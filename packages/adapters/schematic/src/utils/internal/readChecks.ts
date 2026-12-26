import { PerkError } from "@priemskiyyy/perk";

import type { SchematicCheck } from "src/types/SchematicCheck";

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null;

const isAmount = (value: unknown) =>
  value === undefined || value === null || typeof value === "number";

const isCheck = (check: unknown): check is SchematicCheck =>
  isObject(check) &&
  typeof check.flag === "string" &&
  typeof check.value === "boolean" &&
  isAmount(check.feature_allocation) &&
  (!isObject(check.entitlement) || isAmount(check.entitlement.allocation));

const readBody = async (response: Response) => {
  try {
    const body: unknown = await response.json();

    return body;
  } catch (cause) {
    throw new PerkError({
      code: "READ_FAILED",
      message: `Schematic answered with status ${response.status} and a body that is not JSON.`,
      cause,
    });
  }
};

export const readChecks = async (
  response: Response,
): Promise<SchematicCheck[]> => {
  if (!response.ok) {
    throw new PerkError({
      code: "READ_FAILED",
      message: `Schematic answered with status ${response.status}.`,
    });
  }

  const body = await readBody(response);
  const data = isObject(body) ? body.data : undefined;
  const flags = isObject(data) ? data.flags : undefined;

  if (!Array.isArray(flags) || !flags.every(isCheck)) {
    throw new PerkError({
      code: "READ_FAILED",
      message: "Schematic's answer is malformed.",
    });
  }

  return flags;
};
