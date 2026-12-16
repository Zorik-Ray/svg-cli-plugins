import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { test } from "node:test";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { CliHarness } from "../support/CliHarness.js";

const inputs = "doc/transcript";
const read = (file: string) => readFile(join(inputs, file), "utf8");

for (const key of ["cli-1", "cli-1a"]) {
  test(`${key} with optional plugins disabled matches final on both streams`, async (t) => {
    const directory = await mkdtemp(join(tmpdir(), "svg-baseline-"));
    t.after(() => rm(directory, { recursive: true, force: true }));
    await copyFile(join(inputs, "other.svg"), join(directory, "other.svg"));
    const input = await read(`${key}.txt`);
    const expected = { output: await read(`${key}.out`), errors: key === "cli-1" ? await read("cli-1.err") : "", status: 0 };
    for (const args of [["--builtins"], ["--config", resolve(inputs, "builtins.json")]]) {
      assert.deepEqual(await CliHarness.run(input, directory, args), expected);
      await rm(join(directory, key === "cli-1" ? "demo.svg" : "flowchart.svg"));
    }
  });
}

const modes = [[], ["--config", resolve("plugins.config.json")]];

test("code and config: dir and stats match on a fixed cwd without output files", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "svg-commands-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(join(directory, "docs"));
  await mkdir(join(directory, "plugins"));
  await writeFile(join(directory, ".hidden"), "");
  await writeFile(join(directory, "demo.svg"), "<svg/>");
  const input = await read("commands.txt");
  const expected = { output: await read("commands.out"), errors: "", status: 0 };
  for (const args of modes) assert.deepEqual(await CliHarness.run(input, directory, args), expected);
});

test("configured dir alone stays usable after loading errors, disabled commands stay unknown", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "svg-disabled-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const config = join(directory, "plugins.json");
  await writeFile(config, JSON.stringify({ plugins: [
    { module: "./absent" }, { module: resolve("plugins/stats"), enabled: false }, { module: resolve("plugins/dir") },
  ] }));
  const result = await CliHarness.run("dir\nstats\ninit\nhelp\n", directory, ["--config", config]);
  assert.equal(result.status, 0);
  assert.equal(result.errors, "error: plugin not found: ./absent\nerror: unknown command: stats\n");
  assert.match(result.output, /^\[FILE\]  plugins.json\ncanvas 800x600 created/);
  assert.match(result.output, /^dir$/m);
  assert.doesNotMatch(result.output, /^stats$/m);
});

test("flowchart B: both assemblies match the transcript and save identical SVG bytes", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "svg-box-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, "flowchart-box.svg");
  const input = await read("cli-1b.txt");
  const expected = { output: await read("cli-1b.out"), errors: "", status: 0 };
  let first: Buffer | undefined;
  for (const args of modes) {
    assert.deepEqual(await CliHarness.run(input, directory, args), expected);
    const bytes = await readFile(file);
    if (first) assert.deepEqual(bytes, first);
    first = bytes;
    assert.equal(bytes.toString().match(/data-kind="box"/g)?.length, 2);
    const result = await CliHarness.run("read flowchart-box.svg\nstats\nset n2 label check\n", directory, args);
    assert.equal(result.status, 0);
    assert.equal(result.errors, "");
    assert.match(result.output, /rect: 2  text: 2  line: 1  \(total 5, containers 3\)/);
    assert.match(result.output, /box#n2 label updated: "check"/);
    await rm(file);
  }
});

test("individual decorators, declared order, saved content and fallback with no box provider", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "svg-labels-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const config = join(directory, "plugins.json");
  const run = async (names: string[], input: string) => {
    await writeFile(config, JSON.stringify({ plugins: names.map(name => ({ module: resolve("plugins", name) })) }));
    const result = await CliHarness.run(input, directory, ["--config", config]);
    assert.equal(result.status, 0);
    assert.equal(result.errors, "");
    return result.output;
  };
  const create = 'init\ncreate box n 0 0 30 20 "title"\ntree n\n';
  assert.match(await run(["box"], create), /^g#n$/m);
  assert.match(await run(["box", "box-label"], create), /^g#n \(box\)$/m);
  assert.match(await run(["box", "modified-star"], create), /^g#n \*$/m);
  const output = await run(["box", "modified-star", "box-label"], create +
    "save tagged.svg\nset n fill red\ntree n\nundo\ntree n\nredo\ntree n\n");
  assert.deepEqual(output.split("\n").filter(line => line.startsWith("g#n")),
    ["g#n * (box)", "g#n * (box)", "g#n (box)", "g#n * (box)"]);
  const fallback = await run(["box-label", "modified-star"], "read tagged.svg\ntree n\n");
  assert.match(fallback, /^g#n$/m);
  assert.match(fallback, /text#n-label .*"title"/);
});
