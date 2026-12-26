import { entitlement, Perk } from "@priemskiyyy/perk";
import { createMockAdapter } from "@priemskiyyy/perk/mock";
import { vi } from "vitest";

export const createObservedPerk = () => {
  const mock = createMockAdapter();

  const perk = new Perk({
    adapter: mock.adapter,
    schema: { premium: entitlement() },
  });

  const live = { count: 0 };
  const { subscribe } = perk.diagnostics;

  vi.spyOn(perk.diagnostics, "subscribe").mockImplementation((listener) => {
    const stop = subscribe(listener);

    live.count += 1;

    return () => {
      live.count -= 1;
      stop();
    };
  });

  return { mock, perk, live };
};
