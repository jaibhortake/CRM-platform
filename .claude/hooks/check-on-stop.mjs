// Stop hook: before the agent hands back, run the quick checks (no E2E).
// It blocks once; if the agent is already continuing from this hook, let it stop (no infinite loops).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
if (input.stop_hook_active) process.exit(0);
const run = spawnSync("npm", ["run", "check:quick", "--silent"], {
  encoding: "utf8",
  shell: process.platform === "win32",
});
if (run.status !== 0) {
  const output = `${run.stdout}\n${run.stderr}`.trim().split("\n").slice(-60).join("\n");
  process.stderr.write(`npm run check:quick failed. Fix these before finishing:\n${output}\n`);
  process.exit(2);
}
