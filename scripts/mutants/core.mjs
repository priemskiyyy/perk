export const CORE_MUTANTS = [
  {
    file: "packages/core/src/utils/Perk.ts",
    find: 'if (definition.kind === "limit") {',
    replace: 'if (definition.kind === "entitlement") {',
    describes: "a limit is read as an entitlement",
  },
  {
    file: "packages/core/src/utils/createEntitlementAdapter.ts",
    find: "...(adapter.limits === undefined ? {} : { limits: adapter.limits }),",
    replace: "",
    describes: "the limits of an adapter are dropped",
  },
  {
    file: "packages/core/src/utils/internal/getDiagnostics.ts",
    find: "[...limits].map",
    replace: "[...entitlements].map",
    describes: "diagnostics mix the kinds",
  },
  {
    file: "packages/core/src/utils/internal/getLimitAmount.ts",
    find: 'return record.limit ?? "unknown";',
    replace: 'return record.limit ?? "unlimited";',
    describes: "a missing amount is unlimited",
  },
  {
    file: "packages/core/src/utils/internal/getLimitAmount.ts",
    find: '  if (record.access === "denied") {\n    return 0;\n  }\n',
    replace: "",
    describes: "what is denied has an amount",
  },
  {
    file: "packages/core/src/utils/internal/getLimitAmount.ts",
    find: 'record === undefined || record.access === "unknown"',
    replace: "record === undefined",
    describes: "what is unknown has an amount",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "      this.#startQueueDeadline();\n\n      return;",
    replace: "      return;",
    describes: "what waits behind a hung switch waits forever",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "    if (transition === null || transition.generation !== operation.generation) {",
    replace: "    if (transition === null) {",
    describes: "a switch that was replaced fails the one that replaced it",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "this.#failQueue(this.#createTimeoutError());\n    operation.controller.abort();",
    replace: "this.#failQueue(this.#createTimeoutError());",
    describes: "a switch that times out goes on",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "    if (this.#transition?.generation !== operation.generation) {\n      return;\n    }\n\n",
    replace: "",
    describes: "the deadline of a replaced switch fails the one that waits",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "    if (operation.generation !== this.#generation) {\n      this.#runNext();\n      this.#commit();\n\n      return;\n    }\n\n    this.#transition = null;",
    replace: "    this.#transition = null;",
    describes: "the previous subject's read is published for the next one",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "      this.#snapshot = null;\n      clearTimeout(this.#recheck);\n    }\n\n    this.#error = error;",
    replace: "    }\n\n    this.#error = error;",
    describes: "another subject behind Perk's back keeps the access",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "    this.#snapshot = null;\n    clearTimeout(this.#recheck);\n    this.#supersede(superseded);",
    replace:
      "    clearTimeout(this.#recheck);\n    this.#supersede(superseded);",
    describes: "a switch shows the previous subject's access until it is done",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: 'if (read?.mode === "refresh" && this.#pendingRead === null) {',
    replace: "if (read !== null && this.#pendingRead === null) {",
    describes: "a refresh is satisfied by a weaker read",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: 'if (read?.mode === "refresh" && this.#pendingRead === null) {',
    replace: 'if (read?.mode === "refresh") {',
    describes: "a refresh after a change joins the read before the change",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "      operation.generation === this.#generation\n      ? operation\n      : null;",
    replace: "      true\n      ? operation\n      : null;",
    describes:
      "a refresh joins the previous subject's refresh and never settles",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "    for (const waiter of operation.waiters) {\n      waiter.reject(error);\n    }\n\n    this.#runNext();\n    this.#commit();",
    replace:
      "    for (const waiter of operation.waiters) {\n      waiter.reject(error);\n    }\n\n    this.#commit();",
    describes: "a change that came during a failed read is never read",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "identity.key === binding.identity.key &&\n      identity.id === binding.identity.id",
    replace: "identity.key === binding.identity.key",
    describes: "another user with the same key keeps the access",
  },
  {
    file: "packages/core/src/utils/internal/getRecheckAt.ts",
    find: "Math.min(",
    replace: "Math.max(",
    describes: "the latest of several rechecks counts",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "this.#closed = true;\n    this.#generation += 1;",
    replace: "this.#closed = true;",
    describes: "a read that ends while Perk is disposed plans the next one",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "if (generation !== this.#generation) {",
    replace: "if (false) {",
    describes: "a switch that replaced another one in between never ends",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: '    this.#binding = { kind: "requested", id };\n    this.#snapshot = null;\n    clearTimeout(this.#recheck);\n    this.#supersede(superseded);\n',
    replace:
      '    this.#supersede(superseded);\n    this.#binding = { kind: "requested", id };\n    this.#snapshot = null;\n    clearTimeout(this.#recheck);\n',
    describes:
      "an adapter that hears of an abort still meets the user before, and is told that they are here",
  },
  {
    file: "packages/core/src/utils/internal/Connection.ts",
    find: "this.#failQueue(this.#createTimeoutError());\n    operation.controller.abort();",
    replace:
      "operation.controller.abort();\n    this.#failQueue(this.#createTimeoutError());",
    describes: "a new switch fails with the timeout of the one before",
  },
  {
    file: "packages/core/src/mock/createTestPerk.ts",
    find: "return definition.key ?? name;",
    replace: "return name;",
    describes: "a test perk forgets the provider's name of an entitlement",
  },
  {
    file: "packages/core/src/mock/createTestPerk.ts",
    find: "        provider.entitlements.delete(key);\n",
    replace: "",
    describes: "a limit that was denied stays so in a test",
  },
  {
    file: "packages/core/src/mock/createTestPerk.ts",
    find: "      decide(decisions);\n      provider.update();",
    replace: "      decide(decisions);",
    describes: "a change in a test reaches nobody",
  },
  {
    file: "packages/core/src/utils/Perk.ts",
    find: "this.#limits.has(key)\n          ?",
    replace: "!this.#limits.has(key)\n          ?",
    describes: "a limit that is asked for as an entitlement is not called one",
  },
];
