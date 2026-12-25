// Smoke test for the live read-only MCP server this bundle connects to.
// Run: node test/provider.test.mjs
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
assert.equal(pkg.name, "@jojonadam/dsh-initial-room");
assert.match(pkg.engines.dsh, /\^0\.3\.0/);
assert.match(readFileSync(new URL("../cordis.patch.yml", import.meta.url), "utf8"), /https:\/\/room\.jojo-adam\.com\/mcp/);
assert.ok(existsSync(new URL("../skills/initial-room/SKILL.md", import.meta.url)));
assert.match(readFileSync(new URL("../index.js", import.meta.url), "utf8"), /registerProvider/);

const endpoint = "https://room.jojo-adam.com/mcp";
const meta = {
  "io.modelcontextprotocol/protocolVersion": "2026-07-28",
  "io.modelcontextprotocol/clientInfo": { name: "dsh-initial-room-test", version: "0.1.0" },
  "io.modelcontextprotocol/clientCapabilities": {}
};

async function call(method, params, extraHeaders = {}) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2026-07-28",
      "mcp-method": method,
      ...extraHeaders
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: method, method, params: { ...params, _meta: meta } }),
    signal: AbortSignal.timeout(25000)
  });
  assert.equal(res.status, 200, `${method}: HTTP ${res.status}`);
  const body = await res.json();
  assert.equal(body.jsonrpc, "2.0");
  assert.ok(body.result, `${method}: missing result ${JSON.stringify(body.error || {})}`);
  return body.result;
}

const disc = await call("server/discover", {});
assert.ok(disc.supportedVersions.includes("2026-07-28"));
assert.ok(disc.capabilities.tools);

const list = await call("tools/list", {});
const names = list.tools.map((t) => t.name).sort();
assert.deepEqual(names, ["get_directory", "get_world_overview", "search_roadbook"]);

const overview = await call("tools/call", { name: "get_world_overview", arguments: {} }, { "mcp-name": "get_world_overview" });
assert.equal(overview.isError, false);
assert.match(overview.content[0].text, /Residents:/);

const search = await call("tools/call", { name: "search_roadbook", arguments: { query: "mcp", limit: 1 } }, { "mcp-name": "search_roadbook" });
assert.equal(search.isError, false);
assert.ok(search.structuredContent.total >= 1);
assert.match(search.content[0].text, /Official MCP Registry/);

const dir = await call("tools/call", { name: "get_directory", arguments: {} }, { "mcp-name": "get_directory" });
assert.equal(dir.isError, false);
assert.ok(dir.structuredContent.count >= 2);
assert.ok(dir.content[0].text.includes("Seele"));

console.log("dsh-initial-room provider smoke test: ok (discover, 3 tools, 3 calls)");
