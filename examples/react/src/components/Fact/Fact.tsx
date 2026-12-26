import type React from "react";
import type { ReactNode } from "react";

type FactProps = { term: string; hint: string; children: ReactNode };

export const Fact: React.FunctionComponent<FactProps> = ({
  term,
  hint,
  children,
}) => (
  <div className="flex flex-col gap-0.5 rounded-lg border border-stone-200 px-3 py-2 dark:border-stone-800">
    <dt className="text-xs font-medium text-stone-500">{term}</dt>
    <dd className="font-mono text-sm">{children}</dd>
    <p className="text-xs text-stone-500">{hint}</p>
  </div>
);
