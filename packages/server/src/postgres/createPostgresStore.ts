import type { AccessRow } from "src/types/AccessRow";
import type { AccessStore } from "src/types/AccessStore";
import type { Driver } from "src/types/Driver";
import type { Row } from "src/types/Row";
import { parseRow } from "src/utils/internal/parseRow";

const PAGE_SIZE = 1_000;
const COLUMNS = "sources::text as sources, told::text as told";

const READ = `select ${COLUMNS} from access where owner = $1`;
const LOCK = `${READ} for update`;

const CREATE = `insert into access as saved (owner) values ($1)
  on conflict (owner) do update set owner = saved.owner
  returning saved.sources::text as sources, saved.told::text as told`;

const SAVE = `update access
  set sources = $2::text::json, told = $3::text::json, changed_at = now()
  where owner = $1`;

const LIST =
  "select owner from access where owner > $1 order by owner limit $2";

const FORGET = "delete from access where owner = $1";

const readAccess = (row: Row | undefined): AccessRow | null => {
  if (row === undefined) {
    return null;
  }

  const { sources, told } = parseRow(
    `{"sources":${row["sources"]},"told":${row["told"]}}`,
  );

  if (told === null && Object.keys(sources).length === 0) {
    return null;
  }

  return { sources, told };
};

export const createPostgresStore = <TTransaction>({
  query,
  transaction,
}: Driver<TTransaction>): AccessStore<TTransaction> => {
  const lock = async (owner: string, tx: TTransaction) => {
    const [found] = await query(LOCK, [owner], tx);

    if (found !== undefined) {
      return found;
    }

    const [created] = await query(CREATE, [owner], tx);

    return created;
  };

  const change = async (
    owner: string,
    createNext: (row: AccessRow | null) => AccessRow,
    tx: TTransaction,
  ) => {
    const next = createNext(readAccess(await lock(owner, tx)));
    const told = next.told === null ? null : JSON.stringify(next.told);

    await query(SAVE, [owner, JSON.stringify(next.sources), told], tx);

    return next;
  };

  return {
    get: async (owner) => {
      const [found] = await query(READ, [owner], null);

      return readAccess(found);
    },
    change: async (owner, createNext, given) => {
      if (given !== null) {
        return change(owner, createNext, given);
      }

      return transaction((tx) => change(owner, createNext, tx));
    },
    everyone: async function* () {
      let last = "";

      for (;;) {
        const page = await query(LIST, [last, PAGE_SIZE], null);

        for (const { owner } of page) {
          last = `${owner}`;

          yield last;
        }

        if (page.length < PAGE_SIZE) {
          return;
        }
      }
    },
    forget: async (owner) => {
      await query(FORGET, [owner], null);
    },
  };
};
