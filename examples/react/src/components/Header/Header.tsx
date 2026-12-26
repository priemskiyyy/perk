import { Aperture, ArrowCounterClockwise } from "@phosphor-icons/react";
import type React from "react";

import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { PerkStatusBadge } from "src/components/Badge/PerkStatusBadge";
import { IconTile } from "src/components/IconTile/IconTile";
import { SectionNav } from "src/components/Section/SectionNav";
import { clearPageStorage } from "src/utils/pageStorage";

const handleResetPress = () => {
  clearPageStorage();
  window.location.reload();
};

export const Header: React.FunctionComponent = () => (
  <header className="sticky top-0 z-20 border-b border-stone-200/70 bg-stone-50/80 backdrop-blur dark:border-stone-800 dark:bg-stone-950/70">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
      <div className="mr-auto flex min-w-0 items-center gap-2">
        <IconTile icon={Aperture} size="small" />
        <h1 className="text-lg font-semibold">Lumen</h1>
        <PerkStatusBadge />
      </div>
      <div className="order-last w-full min-w-0 lg:order-none lg:w-auto">
        <SectionNav />
      </div>
      <button
        type="button"
        onClick={handleResetPress}
        className={buttonStyles({ variant: "ghost", size: "small" })}
      >
        <ArrowCounterClockwise aria-hidden="true" size={14} weight="bold" />
        Reset demo
      </button>
    </div>
  </header>
);
