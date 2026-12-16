import assert from "node:assert/strict";
import { test } from "node:test";
import { EditorHost } from "../../src/bootstrap/EditorHost.js";
import type { AttributeHandler } from "../../src/application/Extensions.js";

const paint: AttributeHandler = {
  handles: (shape, attr) => shape.kind === "g" && attr === "fill",
  apply(target, attr, value) {
    for (const child of target.children) child.set(attr, value);
    return { message: "paint", undo: "restore" };
  },
};

function setup() {
  const host = new EditorHost();
  const { session } = host;
  session.init();
  session.create("g", "pair", []);
  session.create("rect", "a", ["1", "2", "3", "4"], "pair");
  session.create("circle", "b", ["1", "2", "3"], "pair");
  return host;
}

test("multi-child attribute edit is one transaction, two matching handlers are rejected", () => {
  const { registry, session } = setup();
  session.set("a", "fill", "red");
  assert.throws(() => session.set("a", "label", "x"), /unknown attribute: label/);
  registry.register("attributes", "paint", paint);
  const before = session.state();
  session.set("pair", "fill", "blue");
  const after = session.state();
  assert.equal(after.history.undo, before.history.undo + 1);
  for (const child of session.requireDocument().find("pair").children) assert.equal(child.inspect().attributes.fill, "blue");
  session.undo();
  assert.deepEqual(session.state().document, before.document);
  session.redo();
  assert.deepEqual(session.state(), after);
  registry.register("attributes", "paint-again", paint);
  assert.throws(() => session.set("pair", "fill", "red"), /ambiguous attribute: pair.fill/);
  assert.deepEqual(session.state(), after);
});

test("partial handler failure keeps document and both stacks, with no fallback to group fill", () => {
  const { registry, session } = setup();
  registry.register("attributes", "broken", {
    handles: paint.handles,
    apply(target) {
      target.children[0]!.set("fill", "red");
      throw new Error("stopped");
    },
  });
  session.move("b", "2", "3");
  const moved = session.state();
  session.undo();
  const before = session.state();
  assert.throws(() => session.set("pair", "fill", "red"), /stopped/);
  assert.deepEqual(session.state(), before);
  session.redo();
  assert.deepEqual(session.state(), moved);
});

test("empty extension points use default behavior, decorators compose in order and reject invalid lines", async () => {
  const { registry, session, dispatcher } = setup();
  assert.equal((await dispatcher.execute("missing")).error, "unknown command: missing");
  assert.equal(session.tree("pair").summary, "g#pair");
  registry.register("decorators", "one", { suffix: () => "A" });
  registry.register("decorators", "two", { suffix: () => "B" });
  assert.equal(session.tree("pair").summary, "g#pair A B");
  registry.register("decorators", "invalid", { suffix: () => "\n" });
  assert.throws(() => session.tree(), /invalid tree suffix/);
});

test("bad plugin return values fail at the extension boundary and the next command still runs", async () => {
  const { registry, dispatcher, session } = setup();
  const before = session.state();
  registry.register("commands", "bad", {
    syntax: "bad", withoutDocument: true, run: () => ({ output: [], warnings: 42 as never }),
  });
  registry.register("shapes", "copy", {
    syntax: "create copy <id>", create: () => session.requireDocument().find("a"),
    read: () => session.requireDocument().find("a"),
  });
  registry.register("attributes", "broken", { ...paint, handles: () => "yes" as never });
  assert.equal((await dispatcher.execute("bad")).error, "invalid command result: bad");
  assert.equal((await dispatcher.execute("create copy c")).error, "invalid shape from provider: copy");
  assert.equal((await dispatcher.execute("set a fill blue")).error, "invalid attribute match: a.fill");
  assert.deepEqual(session.state(), before);
  assert.equal((await dispatcher.execute("tree")).error, undefined);
});
