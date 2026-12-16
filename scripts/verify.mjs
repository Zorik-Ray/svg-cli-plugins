import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const A = "36d9930", B = "beff084";
for (const [commit, entry] of [[A, "src/bootstrap/CodePlugins.ts"], [B, "plugins.config.json"]]) {
  const parent = commit + "^";
  assert.equal(git("rev-parse", parent), git("rev-parse", "9e08f61"));
  for (const folder of ["src/application", "src/bootstrap/loader", "plugins/dir", "plugins/stats"]) {
    for (const ref of [parent, commit]) git("cat-file", "-e", ref + ":" + folder);
  }
  git("cat-file", "-e", commit + ":plugins/box");
  assert.equal(git("diff", "--name-only", parent, commit, "--", "src", "plugins", "plugins.config.json",
    ":(exclude)plugins/box/**"), entry);
  console.log(commit, "only changed runtime/config path outside box:", entry);
}
git("diff", "--exit-code", A, B, "--", "plugins/box");

// Compile final in a disposable directory under the checkout so Node resolves the locked dependencies.
const root = mkdtempSync(resolve(".verify-final-"));
try {
  for (const path of git("ls-tree", "-r", "--name-only", "final", "--", "src", "tsconfig.json", "package.json").split("\n")) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), execFileSync("git", ["show", "final:" + path]));
  }
  execFileSync(process.execPath, ["node_modules/typescript/bin/tsc", "-p", root], { stdio: "inherit" });
  const main = "dist/src/bootstrap/Main.js";
  for (const key of ["cli-1", "cli-1a"]) {
    const fixture = ext => readFileSync("doc/transcript/" + key + ext);
    for (const [i, args] of [[join(root, main)], [resolve(main), "--builtins"],
      [resolve(main), "--config", resolve("doc/transcript/builtins.json")]].entries()) {
      const cwd = join(root, key + "-" + i);
      mkdirSync(cwd);
      copyFileSync("doc/transcript/other.svg", join(cwd, "other.svg"));
      const result = spawnSync(process.execPath, args, { input: fixture(".txt"), cwd });
      assert.equal(result.status, 0, String(result.stderr));
      assert.deepEqual(result.stdout, fixture(".out"));
      assert.deepEqual(result.stderr, key === "cli-1" ? fixture(".err") : Buffer.alloc(0));
    }
    console.log(key, "final = builtins = empty config (stdout and stderr)");
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
