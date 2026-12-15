import type { Plugin, PluginContext } from "../../src/application/Extensions.js";
import { DirCommand } from "./DirCommand.js";
import { NodeDirectory } from "./NodeDirectory.js";

class DirPlugin implements Plugin {
  activate(context: PluginContext): void {
    context.register("commands", "dir", new DirCommand(new NodeDirectory()));
  }
}

export default new DirPlugin();
