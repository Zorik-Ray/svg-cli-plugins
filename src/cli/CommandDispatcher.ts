import type { LineExecutor, LineResult } from "../application/LineExecutor.js";
import type { Command } from "../application/Extensions.js";
import { Registry } from "../application/Registry.js";
import { Arguments } from "./Arguments.js";
import { Tokenizer } from "./Tokenizer.js";

export class CommandDispatcher implements LineExecutor {
  private readonly tokenizer = new Tokenizer();

  constructor(
    private readonly requireDocument: () => void = () => {},
    private readonly registry = new Registry(),
  ) {}

  register(name: string, command: Command): void {
    this.registry.register("commands", name, command);
  }

  syntaxes(): readonly string[] {
    return this.registry.all("commands").map((entry) => entry.syntax);
  }

  shapeSyntaxes(): readonly string[] {
    return this.registry.all("shapes").map((entry) => entry.syntax);
  }

  async execute(line: string): Promise<LineResult> {
    try {
      const [name, ...tokens] = this.tokenizer.tokenize(line);
      if (!name) return { output: [] };
      const entry = this.registry.get("commands", name.value);
      if (!entry) throw new Error(`unknown command: ${name.value}`);
      if (!entry.withoutDocument) this.requireDocument();
      const result = await entry.run(new Arguments(tokens, entry.syntax));
      const lines = (value: unknown) => Array.isArray(value) && value.every((line) => typeof line === "string");
      if (!lines(result?.output) || (result.warnings !== undefined && !lines(result.warnings)) ||
          (result.error !== undefined && typeof result.error !== "string")) {
        throw new Error(`invalid command result: ${name.value}`);
      }
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { output: [], error: message.replace(/[\r\n]+/g, " ") };
    }
  }
}
