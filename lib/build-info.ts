import { execFileSync } from "node:child_process";
import packageJson from "../package.json";

/**
 * The short commit id of the deployed build (Fable's R57 build-identity
 * ask). Production containers have no `.git` dir and no `git` binary
 * (Dockerfile's runner stage copies only the standalone build output), so
 * the real id has to come from GIT_COMMIT, a build-time ARG baked in by
 * `docker compose build` (see Dockerfile, docker-compose.yml). Outside a
 * container -- `npm run dev`, `npm test`, a bare checkout -- GIT_COMMIT is
 * unset and this falls back to asking git directly.
 */
function resolveCommit(): string {
  const fromEnv = process.env.GIT_COMMIT?.trim();
  if (fromEnv) return fromEnv;
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], {
      cwd: import.meta.dirname,
      encoding: "utf8",
    }).trim();
  } catch {
    return "unknown";
  }
}

export const buildInfo = {
  version: packageJson.version,
  commit: resolveCommit(),
};
