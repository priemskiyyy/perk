import { entitlement } from "@priemskiyyy/perk";
import { expect, test, vi } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import type { ContextOptions } from "src/types/internal/ContextOptions";
import { TAKEN_NAMES } from "src/utils/constants/names";
import { createContext } from "src/utils/internal/createContext";
import { memory } from "src/utils/memory";

const create = (options: Partial<ContextOptions<string, unknown>> = {}) =>
  createContext({
    schema: { all: entitlement() },
    plans: { free: { all: false }, premium: { all: true } },
    store: memory(),
    adapters: { web: createMockAdapter({ plans: { premium: 1 } }).adapter },
    ...options,
  });

test("trouble goes to the console, unless somebody wants to hear it", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const onTrouble = vi.fn();
  const trouble = { adapter: "web", error: new Error("down") };

  create().onTrouble(trouble);

  expect(log).toHaveBeenCalledWith(
    "perk-server: web does not answer.",
    trouble.error,
  );

  log.mockClear();
  create({ onTrouble }).onTrouble(trouble);

  expect(onTrouble).toHaveBeenCalledWith(trouble);
  expect(log).not.toHaveBeenCalled();
});

test("an onTrouble that throws does not end the work", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const failure = new Error("The reporter is down, too.");

  const { onTrouble } = create({
    onTrouble: () => {
      throw failure;
    },
  });

  expect(() => onTrouble({ adapter: "web", error: null })).not.toThrow();
  expect(log).toHaveBeenCalledWith(expect.any(String), failure);
});

test.each(Object.keys(TAKEN_NAMES))("no adapter is called %s", (name) => {
  const { adapter } = createMockAdapter({ plans: { premium: 1 } });

  expect(() => create({ adapters: { [name]: adapter } })).toThrow(
    `"${name}" is a word of perk-server already`,
  );
});
