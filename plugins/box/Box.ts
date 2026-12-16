import { Group } from "../../src/domain/Group.js";
import { Rect } from "../../src/domain/Rect.js";
import type { Shape } from "../../src/domain/Shape.js";
import { Text } from "../../src/domain/Text.js";

export class Box extends Group {
  private readonly panel: Rect;
  private readonly title: Text;

  constructor(id: string, children: readonly Shape[]) {
    super(id);
    const panel = children.find(child => child.id === `${id}-rect`);
    const title = children.find(child => child.id === `${id}-label`);
    if (!(panel instanceof Rect) || !(title instanceof Text)) {
      throw new Error(`invalid box: ${id} (expected rect#${id}-rect and text#${id}-label)`);
    }
    this.panel = panel;
    this.title = title;
    for (const child of children) this.insertChild(child);
    this.importAttributes({ "data-kind": this.kind });
  }

  override get kind(): string { return "box"; }
  override get canUngroup(): boolean { return false; }
  override get creationSummary(): string {
    return `${super.creationSummary} (g#${this.id} + rect#${this.panel.id} + text#${this.title.id})`;
  }

  override removeChild(child: Shape): void {
    if (child === this.panel || child === this.title) {
      throw new Error(`cannot detach required part: ${child.id}`);
    }
    super.removeChild(child);
  }

  override clone(): Box {
    // Bind the required parts to the new children, never to the previous history snapshot.
    return this.copyAppearanceTo(new Box(this.id, this.children.map(child => child.clone())));
  }

  paint(value: string): string | undefined {
    const old = this.panel.inspect().attributes.fill;
    this.panel.set("fill", value);
    return old;
  }

  rename(value: string): string {
    const old = this.title.inspect().text ?? "";
    this.title.set("text", value);
    return old;
  }
}
