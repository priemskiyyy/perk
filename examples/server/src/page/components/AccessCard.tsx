import type React from "react";

import { AccessRow } from "src/page/components/AccessRow";
import { Card } from "src/page/components/Card";
import { LimitRow } from "src/page/components/LimitRow";

export const AccessCard: React.FunctionComponent = () => (
  <Card
    title="What they may use"
    hint="Your server decides, and the Perk of the app shows it."
  >
    <ul
      aria-label="Features"
      className="flex flex-col divide-y divide-stone-200 dark:divide-stone-800"
    >
      <AccessRow name="filters" label="Film and Noir" />
      <AccessRow name="hdExport" label="HD exports" />
      <LimitRow name="albums" label="Albums" />
    </ul>
  </Card>
);
