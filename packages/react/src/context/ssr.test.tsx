import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { createMockAdapter } from "@priemskiyyy/perk/mock";
import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, test, vi } from "vitest";

import { PerkProvider } from "src/context/PerkProvider";
import { useEntitlement } from "src/hooks/useEntitlement";
import { useLimit } from "src/hooks/useLimit";
import { usePerkStatus } from "src/hooks/usePerkStatus";

test("a server render reads unknown and idle, and a started client hydrates without a mismatch", async () => {
  const mock = createMockAdapter({
    entitlements: { premium: "granted" },
    limits: { widgets: 5 },
  });

  const perk = new Perk({
    adapter: mock.adapter,
    schema: { premium: entitlement(), widgets: limit() },
  });

  const onRecoverableError = vi.fn();

  const View = () => {
    const access = useEntitlement("premium");
    const status = usePerkStatus();
    const widgets = useLimit("widgets");

    return <span>{`${access}/${status.state}/${widgets}`}</span>;
  };

  const view = (
    <PerkProvider perk={perk}>
      <View />
    </PerkProvider>
  );

  const html = renderToString(view);

  expect(html).toContain("unknown/idle/unknown");
  expect(mock.sessions).toEqual([]);

  await perk.start();

  const container = document.createElement("div");

  container.innerHTML = html;
  document.body.append(container);

  const root = await act(() =>
    hydrateRoot(container, view, { onRecoverableError }),
  );

  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(container.textContent).toBe("granted/ready/5");
  act(() => root.unmount());
  container.remove();
});
