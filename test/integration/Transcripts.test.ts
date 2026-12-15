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
