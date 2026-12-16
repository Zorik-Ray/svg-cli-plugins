import type { AttributeHandler } from "../../src/application/Extensions.js";
import type { Shape } from "../../src/domain/Shape.js";
import { Box } from "./Box.js";

export class BoxAttributes implements AttributeHandler {
  handles(target: Pick<Shape, "kind">, attribute: string): boolean {
    return target.kind === "box" && (attribute === "fill" || attribute === "label");
  }

  apply(target: Shape, attribute: string, value: string) {
    if (!(target instanceof Box) || !this.handles(target, attribute)) throw new Error("invalid box attribute");
    const prefix = `box#${target.id}`;
    if (attribute === "fill") {
      const old = target.paint(value);
      return {
        message: `${prefix} fill propagated to ${target.id}-rect`,
        undo: `${prefix} fill restored: ${old ?? "unset"}`,
      };
    }
    const old = target.rename(value);
    return {
      message: `${prefix} label updated: ${JSON.stringify(value)}`,
      undo: `${prefix} label restored: ${JSON.stringify(old)}`,
    };
  }
}
