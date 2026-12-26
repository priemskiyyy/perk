import { PerkDevtools } from "@priemskiyyy/perk-devtools/react";
import type React from "react";
import { useState } from "react";

import { AccessCard } from "src/page/components/AccessCard";
import { AlbumsCard } from "src/page/components/AlbumsCard";
import { CommandsCard } from "src/page/components/CommandsCard";
import { NewsCard } from "src/page/components/NewsCard";
import { PersonSwitch } from "src/page/components/PersonSwitch";
import { perk } from "src/page/perk";
import { session } from "src/page/session";
import type { PersonId } from "src/types/PersonId";

export const Application: React.FunctionComponent = () => {
  const [person, setPerson] = useState<PersonId>("ada");

  const signIn = async (next: PersonId) => {
    if (next !== person) {
      setPerson(next);

      return perk.identity(next);
    }

    await session.switchTo(next);

    return perk.refresh();
  };

  const handlePersonSelect = (next: PersonId) => {
    signIn(next).catch(reportError);
  };

  return (
    <>
      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
        <header className="flex flex-wrap items-center gap-4">
          <div className="mr-auto flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Lumen</h1>
            <p className="text-sm text-stone-500 dark:text-stone-400">
              Pay in one place, and every other place knows it.
            </p>
          </div>
          <PersonSwitch person={person} onPersonSelect={handlePersonSelect} />
        </header>
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <AccessCard />
          <AlbumsCard key={person} />
          <CommandsCard person={person} />
          <NewsCard key={`${person} news`} />
        </div>
      </main>
      <PerkDevtools perk={perk} />
    </>
  );
};
