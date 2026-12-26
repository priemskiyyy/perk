import clsx from "clsx";
import type React from "react";
import type { ReactNode } from "react";

import { CARD_CLASS_NAME } from "examples/shared/ui/styles/cardStyles";

type CardProps = { title: string; hint: string; children: ReactNode };

export const Card: React.FunctionComponent<CardProps> = ({
  title,
  hint,
  children,
}) => (
  <section
    aria-label={title}
    className={clsx("flex min-w-0 flex-col gap-4 p-5", CARD_CLASS_NAME)}
  >
    <header className="flex flex-col gap-1">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      <p className="text-sm text-stone-500 dark:text-stone-400">{hint}</p>
    </header>
    {children}
  </section>
);
