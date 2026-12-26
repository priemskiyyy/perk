import { spawnSync } from "node:child_process";
import {
  chownSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir, userInfo } from "node:os";
import path from "node:path";

const DEBIAN = "/usr/lib/postgresql";

const MISSING =
  "PostgreSQL was not found. Install it, or set PERK_POSTGRES_BIN to the directory of its programs.";

const isRoot = userInfo().uid === 0;

const findPrograms = () => {
  const { PERK_POSTGRES_BIN: given } = process.env;

  if (given !== undefined) {
    return given;
  }

  const versions = existsSync(DEBIAN)
    ? readdirSync(DEBIAN)
        .map((name) => Number.parseInt(name, 10))
        .filter((version) => Number.isInteger(version))
    : [];

  if (versions.length === 0) {
    return "";
  }

  return path.join(DEBIAN, `${Math.max(...versions)}`, "bin");
};

const readUserId = (flag) => {
  const { status, stdout } = spawnSync("id", [flag, "postgres"], {
    encoding: "utf8",
  });

  if (status !== 0) {
    throw new Error(
      "PostgreSQL refuses to run as root, and there is no user `postgres`.",
    );
  }

  return Number.parseInt(stdout, 10);
};

const run = (name, args) => {
  const program = path.join(findPrograms(), name);

  const [command, ...options] = isRoot
    ? ["runuser", "-u", "postgres", "--", program, ...args]
    : [program, ...args];

  const { status, stdout, stderr, error } = spawnSync(command, options, {
    encoding: "utf8",
    cwd: "/",
  });

  if (error?.code === "ENOENT") {
    throw new Error(MISSING);
  }

  if (status !== 0) {
    throw new Error(`${name} failed.\n${stdout}${stderr}`);
  }
};

const findPort = () =>
  new Promise((resolve) => {
    const server = createServer();

    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();

      server.close(() => resolve(port));
    });
  });

/**
 * Starts a new and empty PostgreSQL of this machine, on a free port. `stop`
 * throws its data away. It never touches a database that is there already.
 */
export const startPostgres = async () => {
  const home = mkdtempSync(path.join(tmpdir(), "perk-postgres-"));
  const data = path.join(home, "data");
  const port = await findPort();

  const settings = [
    `-p ${port}`,
    `-k ${home}`,
    "-c listen_addresses=127.0.0.1",
    "-c max_connections=100",
    "-c fsync=off",
    "-c synchronous_commit=off",
    "-c full_page_writes=off",
  ].join(" ");

  const remove = () => rmSync(home, { recursive: true, force: true });

  try {
    if (isRoot) {
      chownSync(home, readUserId("-u"), readUserId("-g"));
    }

    run("initdb", [
      ...["-D", data, "-A", "trust", "-U", "perk", "-E", "UTF8"],
      ...["--locale=C.UTF-8", "--locale-provider=icu", "--icu-locale=en-US"],
    ]);
    run("pg_ctl", [
      ...["-D", data, "-o", settings, "-l", path.join(home, "log")],
      ...["-w", "start"],
    ]);
  } catch (error) {
    remove();

    throw error;
  }

  return {
    url: `postgres://perk@127.0.0.1:${port}/postgres`,
    stop: () => {
      run("pg_ctl", ["-D", data, "-m", "immediate", "-w", "stop"]);
      remove();
    },
  };
};
