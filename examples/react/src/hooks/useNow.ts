import { useEffect, useState } from "react";

export const useNow = (now: () => number) => {
  const [time, setTime] = useState(now);

  useEffect(() => {
    const timer = setInterval(() => setTime(now()), 1_000);

    return () => {
      clearInterval(timer);
    };
  }, [now]);

  return time;
};
