import { useLimit } from "@priemskiyyy/perk-react";
import type React from "react";

import { badgeStyles } from "examples/shared/ui/styles/badgeStyles";

type LimitRowProps = { name: "albums"; label: string };

export const LimitRow: React.FunctionComponent<LimitRowProps> = ({
  name,
  label,
}) => {
  const amount = useLimit(name);

  return (
    <li
      aria-label={label}
      className="flex items-center justify-between gap-3 py-3 text-sm font-medium"
    >
      {label}
      <span
        className={badgeStyles({
          tone: amount === "unknown" ? "warning" : "accent",
        })}
      >
        {amount === "unknown" ? "Asking" : amount}
      </span>
    </li>
  );
};
