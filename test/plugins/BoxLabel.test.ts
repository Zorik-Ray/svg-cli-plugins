import assert from "node:assert/strict";
import { test } from "node:test";
import plugin from "../../plugins/box-label/BoxLabelPlugin.js";
import manifest from "../../plugins/box-label/package.json" with { type: "json" };
import { EditorHost } from "../../src/bootstrap/EditorHost.js";

test("type label uses domain kind, never an arbitrary data-kind on a downgraded group", async () => {
  const host = new EditorHost();
  await host.loader.install({ manifest, plugin });
  const label = host.registry.get("decorators", "box-type-label")!;
  const record = { tag: "g", attributes: { id: "x", "data-kind": "box" }, children: [] };
  assert.equal(label.suffix({ kind: "box", record }), "(box)");
  for (const kind of ["g", "rect", "svg"]) assert.equal(label.suffix({ kind, record }), "");
});
