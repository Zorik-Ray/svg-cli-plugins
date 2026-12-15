import { Circle } from "../domain/Circle.js";
import { Ellipse } from "../domain/Ellipse.js";
import { Group } from "../domain/Group.js";
import { Line } from "../domain/Line.js";
import { NumberValue } from "../domain/NumberValue.js";
import { Rect } from "../domain/Rect.js";
import { Text } from "../domain/Text.js";
import type { Registry } from "../application/Registry.js";
import { StandardShape } from "./StandardShape.js";

export class StandardShapes {
  static register(registry: Registry): void {
    const n = (value?: string) => NumberValue.parse(value ?? "0");
    registry.register("shapes", "rect", new StandardShape(
      "create rect <id> <x> <y> <w> <h> [fill] [in <containerId>]", ["x", "y", "width", "height"],
      (id, v) => new Rect(id, n(v.x), n(v.y), n(v.width), n(v.height)), "fill"));
    registry.register("shapes", "circle", new StandardShape(
      "create circle <id> <cx> <cy> <r> [fill] [in <containerId>]", ["cx", "cy", "r"],
      (id, v) => new Circle(id, n(v.cx), n(v.cy), n(v.r)), "fill"));
    registry.register("shapes", "ellipse", new StandardShape(
      "create ellipse <id> <cx> <cy> <rx> <ry> [fill] [in <containerId>]", ["cx", "cy", "rx", "ry"],
      (id, v) => new Ellipse(id, n(v.cx), n(v.cy), n(v.rx), n(v.ry)), "fill"));
    registry.register("shapes", "line", new StandardShape(
      "create line <id> <x1> <y1> <x2> <y2> [stroke] [in <containerId>]", ["x1", "y1", "x2", "y2"],
      (id, v) => new Line(id, n(v.x1), n(v.y1), n(v.x2), n(v.y2)), "stroke"));
    registry.register("shapes", "text", new StandardShape(
      'create text <id> <x> <y> "content" [in <containerId>]', ["x", "y", "text"],
      (id, v, text) => new Text(id, n(v.x), n(v.y), text)));
    registry.register("shapes", "g", new StandardShape(
      "create g <id> [in <containerId>]", [], (id) => new Group(id)));
  }
}
