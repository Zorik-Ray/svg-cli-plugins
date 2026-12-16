import assert from "node:assert/strict";
import { test } from "node:test";
import plugin from "../../plugins/box/BoxPlugin.js";
import manifest from "../../plugins/box/package.json" with { type: "json" };
import { EditorHost } from "../../src/bootstrap/EditorHost.js";
import { MemoryStore } from "../support/MemoryStore.js";

const args = ["120", "100", "160", "60", "开始"];

async function setup() {
  const files = new MemoryStore();
  const host = new EditorHost(files, message => assert.fail(message));
  await host.loader.install({ manifest, plugin });
  host.session.init();
  return { files, host, session: host.session };
}

test("box alone: template, parameter validation, ID collisions and atomic creation", async () => {
  const { session: s, host } = await setup();
  assert.match((await host.dispatcher.execute("help")).output.join("\n"), /create box/);
  for (const invalid of [args.slice(1), [...args, "extra"], ["0","0","-1","1","x"], ["bad",...args.slice(1)]]) {
    const before = s.state();
    assert.throws(() => s.create("box", "n", invalid));
    assert.deepEqual(s.state(), before);
  }
  for (const id of ["n", "n-label", "n-rect"]) {
    s.create("g", id, []);
    const before = s.state();
    assert.throws(() => s.create("box", "n", args), /id already exists/);
    assert.deepEqual(s.state(), before);
    s.undo();
  }
  s.create("box", "n", args);
  assert.equal(s.requireDocument().count, 3);
  assert.deepEqual(s.show("n-label").attributes, { x: "140", y: "135" });
  assert.equal(s.show("n-rect").attributes.fill, "#4a90d9");
  s.undo();
  assert.equal(s.requireDocument().count, 0);
  s.redo();
  assert.equal(s.requireDocument().find("n").kind, "box");
});

test("fill and label change only their own part, each with one undo and redo", async () => {
  const { session: s, host } = await setup();
  s.create("box", "n", args);
  for (const [key, value] of [["fill", "#f5a623"], ["label", "处理数据 v2"]] as const) {
    const before = s.state();
    s.set("n", key, value);
    const after = s.state();
    assert.equal(after.history.undo, before.history.undo + 1);
    assert.equal(s.show("n").attributes[key], undefined);
    assert.equal(s.show("n-rect").attributes.fill, "#f5a623");
    assert.equal(s.show("n-label").text, key === "label" ? value : "开始");
    s.undo();
    assert.deepEqual(s.state().document, before.document);
    s.redo();
    assert.deepEqual(s.state(), after);
  }
  s.set("n-rect", "fill", "blue");
  assert.throws(() => s.set("n-rect", "label", "bad"), /unknown attribute/);
  s.undo();
  const before = s.state();
  host.registry.register("attributes", "conflict", {
    handles: () => true, apply() { throw new Error("should not run"); },
  });
  assert.throws(() => s.set("n", "fill", "red"), /ambiguous attribute/);
  assert.deepEqual(s.state(), before);
  s.redo();
  assert.equal(s.show("n-rect").attributes.fill, "blue");
});

test("nested box preserves mandatory parts through structural edits and history", async () => {
  const { session: s } = await setup();
  s.create("g", "p", []);
  s.create("box", "n", args, "p");
  s.create("box", "inner", args, "n");
  s.move("n", "10", "20");
  assert.equal(s.show("inner-rect").attributes.x, "130");
  assert.equal(s.show("n-label").attributes.y, "155");
  const moved = s.state();
  s.undo();
  assert.equal(s.show("inner-rect").attributes.x, "120");
  for (const change of [() => s.delete("n-label"), () => s.addto("p", "n-rect"),
    () => s.group("pair", ["n-label", "inner"]), () => s.ungroup("n")]) {
    const before = s.state();
    assert.throws(change, /cannot detach required part|cannot ungroup composite/);
    assert.deepEqual(s.state(), before);
  }
  s.redo();
  assert.deepEqual(s.state(), moved);
  s.delete("n");
  assert.equal(s.requireDocument().count, 1);
  s.undo();
  assert.deepEqual(s.state().document, moved.document);
  s.set("inner", "label", "still a box");
  assert.equal(s.show("inner-label").text, "still a box");
});

test("round trip, fallback without plugin, malformed and duplicate reads retain prior history", async () => {
  const { session: s, files } = await setup();
  s.create("box", "n", args);
  s.create("box", "inner", args, "n");
  s.set("inner", "label", "A & B");
  await s.save("ok.svg");
  const xml = files.contents.get("ok.svg")!;
  assert.match(xml, /<g id="n" data-kind="box"/);
  const saved = s.state().document;
  await s.read("ok.svg");
  assert.deepEqual(s.state().document, saved);
  s.set("inner", "label", "new");
  s.undo();
  const before = s.state();
  for (const invalid of [xml.replace(/<text id="n-label".*<\/text>/, ""),
    xml.replace(/<text id="n-label".*<\/text>/, '<rect id="n-label"/>'),
    xml.replace('id="n-label"', 'id="n-rect"')]) {
    files.contents.set("bad.svg", invalid);
    await assert.rejects(s.read("bad.svg"), /invalid box|id already exists/);
    assert.deepEqual(s.state(), before);
  }
  s.redo();
  assert.equal(s.show("inner-label").text, "new");
  const base = new EditorHost(files).session;
  await base.read("ok.svg");
  assert.equal(base.requireDocument().find("n").kind, "g");
  assert.equal(base.show("inner-label").text, "A & B");
  assert.throws(() => base.set("n", "label", "x"), /unknown attribute/);
});
