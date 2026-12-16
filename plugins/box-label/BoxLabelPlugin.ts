import type { Plugin, PluginContext, TreeDecorator, TreeRow } from "../../src/application/Extensions.js";

class BoxLabelPlugin implements Plugin, TreeDecorator {
  activate(context: PluginContext): void {
    context.register("decorators", "box-type-label", this);
  }

  suffix(row: TreeRow): string {
    return row.kind === "box" ? "(box)" : "";
  }
}

export default new BoxLabelPlugin();
