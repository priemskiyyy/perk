import type { Change } from "src/types/Change";
import type { LumenRelay } from "src/types/LumenRelay";
import type { Mail } from "src/types/Mail";
import type { News } from "src/types/News";

const SUBJECTS: Readonly<Record<Change["kind"], string | null>> = {
  opened: "Welcome",
  trouble: "Your card was declined",
  recovered: "Your card works again",
  closed: "Your plan is over",
  found: null,
};

const getBought = (change: Change) => {
  if (change.kind === "closed") {
    return change.was?.plan ?? null;
  }

  return change.from.plan;
};

export const createWorker = <TTransaction>(
  relay: LumenRelay<TTransaction>,
  { mail, news }: { mail: Mail; news: News },
) =>
  relay.worker({
    perk: {
      changed: async (change, { job }) => {
        const subject = SUBJECTS[change.kind];

        if (subject !== null && getBought(change) === change.plan) {
          await mail.send({ to: change.owner.id, subject, key: job.id });
        }

        news.tell(change);
      },
    },
  });
