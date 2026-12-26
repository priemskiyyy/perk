# Lumen on Solid

The Lumen app from the [React example](../react), rebuilt with [`@priemskiyyy/perk-solid`](../../packages/solid). It runs on the same Perk, the same simulated API and the same accounts from `examples/shared`: switching accounts reads as checking until your API answers for the new one, a purchase unlocks Lumen Pro once your API says so, and the access panel shows what Perk publishes. Nothing leaves your browser.

```sh
pnpm install
pnpm build
pnpm --filter example-solid dev
```

The packages are linked from the workspace, so build them first.

`src/types/Register.d.ts` registers Lumen's Perk once, and `Application.tsx` publishes it with `PerkProvider`. From there, primitives take entitlement names, typed by the schema, and return accessors:

```tsx
import { useEntitlement } from "@priemskiyyy/perk-solid";

const Noir = () => {
  const pro = useEntitlement("pro");

  return (
    <button type="button" disabled={pro() !== "granted"}>
      Noir
    </button>
  );
};
```

The devtools mount through `@priemskiyyy/perk-devtools/solid`, over the same Perk. `pnpm test:unit` runs `src/Application.test.*` in jsdom, and `pnpm test:examples` drives the built app in Chromium (`../frameworks.spec.ts`).
