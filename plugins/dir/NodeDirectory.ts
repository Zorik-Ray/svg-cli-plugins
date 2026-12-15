import { readdir } from "node:fs/promises";
import type { Directory, DirectoryEntry } from "./Directory.js";

export class NodeDirectory implements Directory {
  cwd(): string { return process.cwd(); }

  async list(path: string): Promise<readonly DirectoryEntry[]> {
    const entries = await readdir(path, { withFileTypes: true });
    return entries.map((entry) => ({ name: entry.name, directory: entry.isDirectory() }));
  }
}
