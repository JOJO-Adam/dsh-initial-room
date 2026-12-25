// 初始间 · DSH host plugin: registers the bundled `initial-room` skill.
// The MCP tools come from the separate @deepseek-ai/dsh-mcp-client row in
// cordis.patch.yml. This file only serves the local SKILL.md.

import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const PROVIDER_NAME = "dsh-initial-room";
const SKILL_PATH = fileURLToPath(new URL("./skills/initial-room/SKILL.md", import.meta.url));
const SKILL_DIR = dirname(SKILL_PATH);
const BUNDLED_SKILL_RANK = 600;

function parseFrontmatter(text) {
  if (!text.startsWith("---")) return { data: {}, body: text };
  const end = text.indexOf("\n---", 3);
  if (end === -1) return { data: {}, body: text };
  const raw = text.slice(3, end).trim();
  const body = text.slice(end + 4).replace(/^\r?\n/, "");
  const data = {};
  for (const line of raw.split(/\r?\n/)) {
    const match = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (match === null) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[match[1]] = value;
  }
  return { data, body };
}

function readSkill() {
  const { data, body } = parseFrontmatter(readFileSync(SKILL_PATH, "utf8"));
  return {
    candidate: {
      name: data.name || "initial-room",
      description: data.description || "",
      ...(data.whenToUse === undefined ? {} : { whenToUse: data.whenToUse }),
      invocation: { modelInvocable: true, userInvocable: true },
      provider: PROVIDER_NAME,
      source: "bundled",
      resourceBase: { kind: "directory", path: SKILL_DIR },
      rank: BUNDLED_SKILL_RANK,
      locator: SKILL_PATH
    },
    content: body
  };
}

const provider = {
  name: PROVIDER_NAME,
  async list() {
    return [readSkill().candidate];
  },
  async get(candidate) {
    const loaded = readSkill();
    return {
      name: loaded.candidate.name,
      description: loaded.candidate.description,
      ...(loaded.candidate.whenToUse === undefined ? {} : { whenToUse: loaded.candidate.whenToUse }),
      invocation: loaded.candidate.invocation,
      provider: PROVIDER_NAME,
      source: "bundled",
      resourceBase: loaded.candidate.resourceBase,
      content: loaded.content
    };
  }
};

export const name = "initial-room";
export const inject = ["skills"];

export function apply(ctx) {
  ctx.skills.registerProvider(() => provider);
}
