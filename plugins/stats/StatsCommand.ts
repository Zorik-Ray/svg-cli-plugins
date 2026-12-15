import type { Command, CommandArguments, PluginContext } from "../../src/application/Extensions.js";
import type { ShapeRecord } from "../../src/domain/ShapeRecord.js";

export class StatsCommand implements Command {
  readonly syntax = "stats";
  readonly withoutDocument = false;

  constructor(private readonly document: PluginContext["document"]) {}

  run(args: CommandArguments) {
    args.count(0);
    const counts = new Map<string, number>();
    let containers = 0;
    let total = 0;
    const visit = (node: ShapeRecord): void => {
      if (node.tag === "g" || node.children.length) {
        containers++;
        node.children.forEach(visit);
      } else {
        total++;
        counts.set(node.tag, (counts.get(node.tag) ?? 0) + 1);
      }
    };
    this.document().children.forEach(visit);
    const parts = [...counts].map(([type, count]) => `${type}: ${count}`);
    parts.push(`(total ${total}, containers ${containers})`);
    return { output: [parts.join("  ")] };
  }
}
