import { createMockAdapter } from "src/mock/createMockAdapter";
import { testEntitlementAdapter } from "src/testing/testEntitlementAdapter";

const createFixture = (fixed: boolean) => {
  const mock = createMockAdapter({
    entitlements: { premium: "granted" },
    fixed,
  });

  return {
    adapter: mock.adapter,
    keys: ["premium", "pro_exports"],
    provider: {
      update: mock.update,
      listeners: () =>
        mock.sessions.filter((session) => !session.disposed).length,
    },
  };
};

testEntitlementAdapter({
  name: "mock",
  identity: "managed",
  create: () => createFixture(false),
});

testEntitlementAdapter({
  name: "fixed mock",
  identity: "fixed",
  create: () => createFixture(true),
});

testEntitlementAdapter({
  name: "mock without change events",
  identity: "fixed",
  create: () => {
    const { adapter, keys } = createFixture(true);

    return { adapter, keys };
  },
});
