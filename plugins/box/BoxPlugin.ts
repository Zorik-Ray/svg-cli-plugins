import type { Plugin, PluginContext } from "../../src/application/Extensions.js";
import { BoxAttributes } from "./BoxAttributes.js";
import { BoxProvider } from "./BoxProvider.js";

class BoxPlugin implements Plugin {
  activate(context: PluginContext): void {
    context.register("shapes", "box", new BoxProvider());
    context.register("attributes", "box-attributes", new BoxAttributes());
  }
}

export default new BoxPlugin();
