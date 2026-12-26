import type React from "react";
import { useEffect, useState } from "react";

import { Card } from "src/page/components/Card";
import { session } from "src/page/session";

export const NewsCard: React.FunctionComponent = () => {
  const [lines, setLines] = useState<string[]>([]);

  useEffect(
    () =>
      session.listen(({ plan, kind }) => {
        setLines((before) => [...before, `${plan} ${kind}`]);
      }),
    [],
  );

  return (
    <Card
      title="What your worker heard"
      hint="Each change comes once, however often the shop tells it."
    >
      {lines.length === 0 ? (
        <p className="text-sm text-stone-500">Nothing yet.</p>
      ) : (
        <ol aria-label="Changes" className="flex flex-col gap-1 text-sm">
          {lines.map((line, index) => (
            <li key={`${index} ${line}`}>{line}</li>
          ))}
        </ol>
      )}
    </Card>
  );
};
