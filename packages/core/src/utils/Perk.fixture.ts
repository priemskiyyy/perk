import { createMockAdapter } from "src/mock/createMockAdapter";
import type {
  MockAdapterOptions,
  MockProvider,
} from "src/mock/createMockAdapter";
import type { PerkStatus } from "src/types/PerkStatus";
import { entitlement } from "src/utils/entitlement";
import { Perk } from "src/utils/Perk";

export const schema = {
  premium: entitlement(),
  exports: entitlement({ key: "pro_exports" }),
};

export const createPerk = (
  options: MockAdapterOptions = {},
  perkOptions: { timeout?: number; now?: () => number } = {},
) => {
  const mock = createMockAdapter(options);
  const perk = new Perk({ adapter: mock.adapter, schema, ...perkOptions });

  return { mock, perk };
};

export const flushMicrotasks = async () => {
  for (let index = 0; index < 20; index += 1) {
    await Promise.resolve();
  }
};

export const readAt = (mock: MockProvider, index: number) => {
  const read = mock.reads[index];

  if (read === undefined) {
    throw new Error(
      `Expected read ${index}; observed ${mock.reads.length} reads.`,
    );
  }

  return read;
};

export const switchAt = (mock: MockProvider, index: number) => {
  const change = mock.switches[index];

  if (change === undefined) {
    throw new Error(
      `Expected switch ${index}; observed ${mock.switches.length} switches.`,
    );
  }

  return change;
};

export const readView = (perk: Perk<typeof schema>) => ({
  premium: perk.entitlement("premium").get(),
  exports: perk.entitlement("exports").get(),
  snapshot: perk.snapshot.get(),
});

export const getEvidence = (status: PerkStatus) => {
  if (status.state === "ready" || status.state === "error") {
    return status.evidence;
  }

  return null;
};
