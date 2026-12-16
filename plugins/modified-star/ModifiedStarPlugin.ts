import type { Plugin, PluginContext, TreeDecorator, TreeRow } from "../../src/application/Extensions.js";
import type { ShapeRecord } from "../../src/domain/ShapeRecord.js";

class ModifiedStarPlugin implements Plugin, TreeDecorator {
  activate(context: PluginContext): void {
    context.register("decorators", "modified-star", this);
  }

  suffix({ record, saved }: TreeRow): string {
    return saved && this.same(record, saved) ? "" : "*";
  }

  // Attribute order is insignificant in XML. Child order determines painting order.
  private same(current: ShapeRecord, saved: ShapeRecord): boolean {
    if (current.tag !== saved.tag || current.text !== saved.text ||
        current.children.length !== saved.children.length) return false;
    const attrs = Object.entries(current.attributes);
    return attrs.length === Object.keys(saved.attributes).length &&
      attrs.every(([key, value]) => saved.attributes[key] === value) &&
      current.children.every((child, index) => this.same(child, saved.children[index]!));
  }
}

export default new ModifiedStarPlugin();
