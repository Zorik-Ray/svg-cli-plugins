import type { ShapeProvider } from "../application/Extensions.js";
import type { Shape } from "../domain/Shape.js";
import type { ShapeRecord } from "../domain/ShapeRecord.js";

export class StandardShape implements ShapeProvider {
  constructor(
    readonly syntax: string,
    private readonly parameters: readonly string[],
    private readonly build: (id: string, values: Readonly<Record<string, string>>, text: string) => Shape,
    private readonly optionalStyle?: string,
  ) {}

  create(id: string, parameters: readonly string[]): Shape {
    const required = this.parameters.length;
    if (parameters.length < required || parameters.length > required + (this.optionalStyle ? 1 : 0)) {
      throw new Error(`invalid parameters for ${this.syntax.split(" ")[1]}`);
    }
    const values = Object.fromEntries(this.parameters.map((key, index) => [key, parameters[index]!]));
    if (this.optionalStyle && parameters[required] !== undefined) values[this.optionalStyle] = parameters[required]!;
    const shape = this.build(id, values, values.text ?? "");
    delete values.text;
    shape.importAttributes(values);
    return shape;
  }

  read(id: string, record: ShapeRecord, children: readonly Shape[]): Shape {
    const shape = this.build(id, record.attributes, record.text ?? "");
    shape.validateContent(record.text ?? "");
    shape.importAttributes(record.attributes);
    for (const child of children) shape.asGroup().insertChild(child);
    return shape;
  }
}
