import type { Plugin, PluginContext } from "../../src/application/Extensions.js";
import { StatsCommand } from "./StatsCommand.js";

class StatsPlugin implements Plugin {
  activate(context: PluginContext): void {
    context.register("commands", "stats", new StatsCommand(context.document));
  }
}

export default new StatsPlugin();
