import type { Command, CommandArguments } from "../../src/application/Extensions.js";
import type { Directory, DirectoryEntry } from "./Directory.js";

export class DirCommand implements Command {
  readonly syntax = "dir";
  readonly withoutDocument = true;

  constructor(private readonly directory: Directory) {}

  async run(args: CommandArguments) {
    args.count(0);
    const path = this.directory.cwd();
    let entries: readonly DirectoryEntry[];
    try {
      entries = await this.directory.list(path);
    } catch {
      throw new Error(`cannot read directory: ${path}`);
    }
    const output = entries.filter(({ name }) => name !== "." && name !== "..")
      .sort(DirCommand.compare)
      .map((entry) => `${entry.directory ? "[DIR]" : "[FILE]"}  ${entry.name}`);
    return { output: output.length ? output : ["(empty directory)"] };
  }

  private static compare(left: DirectoryEntry, right: DirectoryEntry): number {
    if (left.directory !== right.directory) return left.directory ? -1 : 1;
    if (left.name === right.name) return 0;
    return left.name < right.name ? -1 : 1;
  }
}
