import type {
  MockEntitlement,
  MockProvider,
  MockSnapshot,
} from "src/mock/createMockAdapter";
import type { EntitlementAdapter } from "src/types/EntitlementAdapter";

type Call = { startedAt: number; isSettled: () => boolean };

type Watched = {
  adapter: EntitlementAdapter<{ calls: number }, MockSnapshot, MockEntitlement>;
  native: { calls: number };
  overlaps: string[];
  handleCall: () => void;
  handleAbort: () => void;
};

export const createWatchedAdapter = (
  mock: MockProvider,
  { timeout }: { timeout: number },
): Watched => {
  const reads: Call[] = [];

  const isReadBusy = ({ startedAt, isSettled }: Call) =>
    !isSettled() && Date.now() - startedAt < timeout;

  const watch = (name: string) => {
    if (mock.switches.some(({ settled }) => !settled)) {
      watched.overlaps.push(`a ${name} during a switch`);
    }

    if (reads.some(isReadBusy)) {
      watched.overlaps.push(`a ${name} during a read`);
    }

    watched.native = { calls: watched.native.calls + 1 };
  };

  const listen = (signal: AbortSignal) =>
    signal.addEventListener("abort", () => watched.handleAbort());

  const watched: Watched = {
    native: { calls: 0 },
    overlaps: [],
    handleCall: () => {},
    handleAbort: () => {},
    adapter: {
      name: "watched",
      open: (request) => {
        const session = mock.adapter.open(request);

        return {
          get native() {
            return watched.native;
          },
          read: (readRequest) => {
            watch("read");
            listen(readRequest.signal);

            const answer = session.read(readRequest);
            const read = mock.reads.at(-1);

            reads.push({
              startedAt: Date.now(),
              isSettled: () => read?.settled === true,
            });
            watched.handleCall();

            return answer;
          },
          identity: (id, options) => {
            watch("switch");
            listen(options.signal);
            watched.handleCall();

            return session.identity?.(id, options);
          },
          dispose: session.dispose,
        };
      },
    },
  };

  return watched;
};
