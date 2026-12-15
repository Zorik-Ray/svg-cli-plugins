export interface DirectoryEntry {
  readonly name: string;
  readonly directory: boolean;
}

export interface Directory {
  cwd(): string;
  list(path: string): Promise<readonly DirectoryEntry[]>;
}
