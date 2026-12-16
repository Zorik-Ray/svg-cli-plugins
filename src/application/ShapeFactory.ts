import type { Shape } from "../domain/Shape.js";
import type { ShapeRecord } from "../domain/ShapeRecord.js";
import type { ShapeProvider } from "./Extensions.js";
import type { Registry } from "./Registry.js";

export class ShapeFactory {
  constructor(readonly registry: Registry) {}

  create(type: string, id: string, parameters: readonly string[]): Shape {
    const shape = this.provider(type).create(id, parameters);
    return this.checked(shape, id, type);
  }

  fromRecord(record: ShapeRecord): Shape {
    const id = record.attributes.id;
    if (!id) throw new Error(`missing id on <${record.tag}>`);
    const marker = record.attributes["data-kind"];
    const marked = marker ? this.registry.get("shapes", marker) : undefined;
    const type = marker && marked?.element === record.tag ? marker : record.tag;
    const provider = this.provider(type);
    const children = record.children.map((child) => this.fromRecord(child));
    const shape = provider.read(id, record, children);
    if (shape?.tag !== record.tag) throw new Error(`invalid SVG element for ${type}: ${record.tag}`);
    return this.checked(shape, id, type);
  }

  private checked(shape: Shape, id: string, type: string): Shape {
    if (shape?.id !== id || shape.kind !== type) throw new Error(`invalid shape from provider: ${type}`);
    return shape;
  }

  private provider(type: string): ShapeProvider {
    const provider = this.registry.get("shapes", type);
    if (!provider) throw new Error(`unknown shape type: ${type} (is the plugin loaded?)`);
    return provider;
  }
}
