import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdir, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EditorHost } from "../../src/bootstrap/EditorHost.js";
import type { Command, Plugin } from "../../src/application/Extensions.js";

const echo: Command = { syntax: "echo", withoutDocument: true, run: () => ({ output: ["ok"] }) };

test("code installation stages all categories and preserves prior registrations on rejection", async () => {
  const errors: string[] = [];
  const host = new EditorHost(undefined, (message) => errors.push(message));
  const { loader, dispatcher, registry } = host;
  const plugin: Plugin = { activate(ctx) { ctx.register("commands", "echo", echo); } };
  await loader.install({ manifest: { name: "first", contributes: { commands: ["echo"] } }, plugin });
  const before = registry.manifest();
  await loader.install({
    manifest: { name: "conflict", contributes: { commands: ["new", "echo"], decorators: ["star"] } },
    plugin: { activate(ctx) {
      ctx.register("commands", "new", echo);
      ctx.register("decorators", "star", { suffix: () => "*" });
      ctx.register("commands", "echo", echo);
    } },
  });
  await loader.install({
    manifest: { name: "double" },
    plugin: { activate(ctx) {
      ctx.register("commands", "twice", echo);
      ctx.register("commands", "twice", echo);
    } },
  });
  await loader.install({
    manifest: { name: "throw" },
    plugin: { async activate(ctx) {
      ctx.register("commands", "late", echo);
      throw new Error("partial");
    } },
  });
  assert.deepEqual(errors, [
    "error: duplicate registration: commands/echo",
    "error: duplicate registration: commands/twice",
    "error: plugin failed to activate: throw (partial)",
  ]);
  assert.deepEqual(registry.manifest(), before);
  assert.deepEqual((await dispatcher.execute("echo")).output, ["ok"]);
});

test("config resolution, ESM evaluation, manifest, options, skip and continuation", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "svg-loader-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const config = join(root, "plugins.json");
  const fixture = async (folder: string, name: string, source: string, contributes = {}) => {
    const directory = join(root, folder);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, "package.json"), JSON.stringify({ name, type: "module", main: "index.js", contributes }));
    await writeFile(join(directory, "index.js"), source);
  };
  const register = `ctx.register("commands", "ok", {syntax:"ok", withoutDocument:true, run:()=>({output:[options.value]})});`;
  await fixture("empty", "empty", "export const named = 1;");
  await fixture("untrue", "untrue", `export default { activate(ctx, options) { ${register} } }`, { decorators: ["ok"] });
  await fixture("broken", "broken", `export default { activate(ctx, options) { ${register} throw Error('oops'); } }`);
  await fixture("dependency", "dependency", `import './absent.js';`);
  await fixture("eval", "eval", `throw Error('evaluate');`);
  await fixture("node_modules/@sample/ok", "ok", `export default { activate(ctx, options) { ${register} } }`, { commands: ["ok"] });
  await writeFile(config, JSON.stringify({ plugins: [
    { module: "./skip", enabled: false }, { module: "./unknown" }, { module: "./empty" }, { module: "./untrue" },
    { module: "./broken" }, { module: "./dependency" }, { module: "./eval" },
    { module: "@sample/ok", options: { value: "received" } }, { module: "@sample/ok" },
  ] }));
  const errors: string[] = [];
  const host = new EditorHost(undefined, (message) => errors.push(message));
  await host.loader.configure(config);
  assert.deepEqual(errors.slice(0, 4), [
    "error: plugin not found: ./unknown",
    "error: plugin has no default export: ./empty",
    "error: plugin manifest mismatch: untrue (declared: decorators/ok, registered: commands/ok)",
    "error: plugin failed to activate: broken (oops)",
  ]);
  assert.match(errors[4]!, /^error: plugin failed to activate: dependency \(.*absent.js/);
  assert.deepEqual(errors.slice(5), ["error: plugin failed to activate: eval (evaluate)", "error: duplicate registration: commands/ok"]);
  assert.deepEqual((await host.dispatcher.execute("ok")).output, ["received"]);
  assert.deepEqual((await host.dispatcher.execute("init")).output, ["canvas 800x600 created"]);
});

test("invalid config is rejected before any modules load, built-ins still work", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "svg-config-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const path = join(root, "config.json");
  for (const source of ["{", "null", "{}", '{"plugins":[{"module":"missing"},{}]}',
    '{"plugins":[{"module":"ok","enabled":0}]}', '{"plugins":[{"module":"ok","options":[]}]}']) {
    const errors: string[] = [];
    const host = new EditorHost(undefined, (message) => errors.push(message));
    await writeFile(path, source);
    await host.loader.configure(path);
    assert.deepEqual(errors, ["error: invalid plugin config"]);
    assert.equal((await host.dispatcher.execute("init")).error, undefined);
    assert.equal(host.registry.all("shapes").length, 6);
  }
});

test("relative packages use their installed manifest even with an external build directory", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "svg-manifest-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const directory = join(root, "plugin");
  await mkdir(directory);
  await writeFile(join(root, "entry.mjs"), `export default { activate() {} };`);
  await writeFile(join(directory, "package.json"), JSON.stringify({
    name: "local", main: "../entry.mjs", contributes: { shapes: ["missing"] },
  }));
  const config = join(root, "plugins.json");
  await writeFile(config, JSON.stringify({ plugins: [{ module: "./plugin" }] }));
  const errors: string[] = [];
  const host = new EditorHost(undefined, (message) => errors.push(message));
  await host.loader.configure(config);
  assert.deepEqual(errors, ["error: plugin manifest mismatch: local (declared: shapes/missing, registered: )"]);
});
