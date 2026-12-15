import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorHost } from "../../src/bootstrap/EditorHost.js";
import stats from "../../plugins/stats/StatsPlugin.js";
import manifest from "../../plugins/stats/package.json" with { type: "json" };

test("stats alone tracks DFS order, empty groups and leaves, without touching history", async () => {
  const { dispatcher, loader, session } = new EditorHost();
  const run = dispatcher.execute.bind(dispatcher);
  assert.equal((await run("stats")).error, "unknown command: stats");
  await loader.install({ manifest, plugin: stats });
  await run("init");
  assert.deepEqual((await run("stats")).output, ["(total 0, containers 0)"]);
  assert.equal((await run("stats all")).error, "usage: stats");
  const help = (await run("help")).output;
  assert.ok(help.includes("stats"));
  assert.ok(!help.includes("dir"));
  for (const command of ["create g a", "create g b in a", "create rect r 0 0 1 2", "create text t 0 1 hi in a",
    "create rect q 2 3 4 5 in a", "create circle c 0 0 1 in b", "move q 4 5", "undo"]) {
    assert.equal((await run(command)).error, undefined);
  }
  const state = session.state();
  assert.deepEqual((await run("stats")).output, ["circle: 1  text: 1  rect: 2  (total 4, containers 2)"]);
  assert.deepEqual(state, session.state());
  await run("back r");
  assert.deepEqual((await run("stats")).output, ["rect: 2  circle: 1  text: 1  (total 4, containers 2)"]);
  await run("delete c");
  assert.deepEqual((await run("stats")).output, ["rect: 2  text: 1  (total 3, containers 2)"]);
});
