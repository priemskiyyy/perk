import type { Refusal } from "@priemskiyyy/perk-server/hono";
import type React from "react";
import { useEffect, useState } from "react";

import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { api } from "src/page/api";
import { Card } from "src/page/components/Card";
import { parseAlbums } from "src/page/parseAlbums";
import { parseRefusal } from "src/page/parseRefusal";

const formatPlans = (plans: readonly string[]) =>
  plans.length === 0 ? "No plan has it." : `Try ${plans.join(" or ")}.`;

const formatRefusal = (refusal: Refusal): string => {
  if (refusal.code === "ACCESS_UNKNOWN") {
    return "A shop does not answer. Please try again in a moment.";
  }

  if (refusal.code === "LIMIT_REACHED") {
    return `You have ${refusal.used} of ${refusal.limit}. ${formatPlans(refusal.plans)}`;
  }

  return `This is not in your plan. ${formatPlans(refusal.plans)}`;
};

const explainFailure = (error: unknown) => {
  reportError(error);

  return "The server did not answer. Please try again.";
};

export const AlbumsCard: React.FunctionComponent = () => {
  const [count, setCount] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const response = await api.api.albums.$get();

      if (response.ok) {
        setCount(parseAlbums(await response.json()).count);
      }
    };

    load().catch((error: unknown) => setProblem(explainFailure(error)));
  }, []);

  const create = async () => {
    const response = await api.api.albums.$post();

    if (!response.ok) {
      setProblem(formatRefusal(parseRefusal(await response.json())));

      return;
    }

    setCount(parseAlbums(await response.json()).count);
    setProblem(null);
  };

  const handleCreatePress = () => {
    create().catch((error: unknown) => setProblem(explainFailure(error)));
  };

  return (
    <Card
      title="Albums"
      hint="The server counts them, so nobody gets around the limit in the app."
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleCreatePress}
          className={buttonStyles({ variant: "primary" })}
        >
          Create an album
        </button>
        <output aria-label="Count of albums" className="text-sm">
          {count}
        </output>
      </div>
      {problem === null ? null : (
        <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
          {problem}
        </p>
      )}
    </Card>
  );
};
