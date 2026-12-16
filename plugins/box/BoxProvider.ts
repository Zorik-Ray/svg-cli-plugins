import type { ShapeProvider } from "../../src/application/Extensions.js";
import { NumberValue } from "../../src/domain/NumberValue.js";
import { Rect } from "../../src/domain/Rect.js";
import type { Shape } from "../../src/domain/Shape.js";
import type { ShapeRecord } from "../../src/domain/ShapeRecord.js";
import { Text } from "../../src/domain/Text.js";
import { Box } from "./Box.js";

export class BoxProvider implements ShapeProvider {
  readonly syntax = 'create box <id> <x> <y> <w> <h> "<title>" [in <containerId>]';
  readonly element = "g";

  create(id: string, args: readonly string[]): Box {
    if (args.length !== 5) throw new Error("invalid parameters for box");
    const x = NumberValue.parse(args[0]!);
    const y = NumberValue.parse(args[1]!);
    const width = NumberValue.nonnegative(args[2]!, "width");
    const height = NumberValue.nonnegative(args[3]!, "height");
    const rect = new Rect(`${id}-rect`, x, y, width, height);
    rect.set("fill", "#4a90d9");
    return new Box(id, [rect, new Text(`${id}-label`, x + 20, y + height / 2 + 5, args[4]!)]);
  }

  read(id: string, record: ShapeRecord, children: readonly Shape[]): Box {
    const box = new Box(id, children);
    box.validateContent(record.text ?? "");
    box.importAttributes(record.attributes);
    return box;
  }
}
