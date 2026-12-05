// PreToolUse hook: the agent may never edit or write .env files (secrets stay with humans).
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const tool = input.tool_input ?? {};
const touched = [tool.file_path, tool.notebook_path, tool.command].filter(Boolean).join(" ");
if (/(^|[\s/\\"'])\.env(\.|\b|$)/.test(touched) && !/\.env\.example/.test(touched)) {
  process.stderr.write("Blocked: .env files hold secrets and are edited by humans only.\n");
  process.exit(2);
}
