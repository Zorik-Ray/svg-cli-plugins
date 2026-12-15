import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EditorHost } from "../../src/bootstrap/EditorHost.js";
import { Arguments } from "../../src/cli/Arguments.js";
import { DirCommand } from "../../plugins/dir/DirCommand.js";
import { NodeDirectory } from "../../plugins/dir/NodeDirectory.js";
import type { DirectoryEntry } from "../../plugins/dir/Directory.js";
import dir from "../../plugins/dir/DirPlugin.js";
import manifest from "../../plugins/dir/package.json" with { type: "json" };
import { MemoryStore } from "../support/MemoryStore.js";

const args = new Arguments([], "dir");

test("directory double: hidden entries, exact spacing, stable ordering, empty and failure", async () => {
  const entries: DirectoryEntry[] = [
    { name: "b", directory: true }, { name: ".env", directory: false }, { name: "x", directory: false },
    { name: "a", directory: true }, { name: "..", directory: true }, { name: ".", directory: true },
    { name: ".data", directory: true }, { name: "Z", directory: false },
  ];
  const command = new DirCommand({ cwd: () => "/cwd", list: async () => entries });
  const expected = ["[DIR]  .data", "[DIR]  a", "[DIR]  b", "[FILE]  .env", "[FILE]  Z", "[FILE]  x"];
  assert.deepEqual((await command.run(args)).output, expected);
  entries.reverse();
  assert.deepEqual((await command.run(args)).output, expected);
  entries.length = 0;
  assert.deepEqual((await command.run(args)).output, ["(empty directory)"]);
  const denied = new DirCommand({ cwd: () => "/cwd", list: async () => { throw Error("denied"); } });
  await assert.rejects(denied.run(args), /cannot read directory: \/cwd/);
});

test("real Node adapter reads only the fixed directory, including dot files", async (t) => {
  const path = await mkdtemp(join(tmpdir(), "svg-dir-"));
  t.after(() => rm(path, { recursive: true, force: true }));
  const adapter = new NodeDirectory();
  t.mock.method(adapter, "cwd", () => path);
  const command = new DirCommand(adapter);
  assert.deepEqual((await command.run(args)).output, ["(empty directory)"]);
  await mkdir(join(path, "sub"));
  await writeFile(join(path, "sub", "hidden"), "");
  await writeFile(join(path, ".file"), "");
  assert.deepEqual((await command.run(args)).output, ["[DIR]  sub", "[FILE]  .file"]);
});

test("dir alone works before init and both success and failure preserve IO state and redo", async () => {
  const cwd = process.cwd();
  const files = new MemoryStore();
  const { dispatcher, session, loader, registry } = new EditorHost(files);
  const run = dispatcher.execute.bind(dispatcher);
  assert.equal((await run("dir")).error, "unknown command: dir");
  await loader.install({ manifest, plugin: dir });
  assert.equal((await run("dir")).error, undefined);
  assert.equal((await run("dir x")).error, "usage: dir");
  await run("init");
  assert.ok((await run("help")).output.includes("dir"));
  assert.equal((await run("stats")).error, "unknown command: stats");
  await run("save elsewhere/demo.svg");
  await run("read elsewhere/demo.svg");
  const blocked = session.state();
  await run("dir");
  assert.deepEqual(session.state(), blocked);
  await run("create g test");
  await run("create g next");
  await run("undo");
  const before = session.state();
  assert.equal((await run("dir")).error, undefined);
  assert.deepEqual(session.state(), before);
  registry.register("commands", "fail", new DirCommand({ cwd: () => cwd, list: async () => { throw Error(); } }));
  assert.equal((await run("fail")).error, `cannot read directory: ${cwd}`);
  assert.deepEqual(session.state(), before);
  assert.equal(process.cwd(), cwd);
  assert.equal((await run("redo")).error, undefined);
});
