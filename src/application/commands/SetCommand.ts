import type { SvgDocument } from "../../domain/SvgDocument.js";
import type { AttributeHandler } from "../Extensions.js";
import { EditCommand } from "./EditCommand.js";

export class SetCommand extends EditCommand {
  constructor(
    private readonly id: string,
    private readonly name: string,
    private readonly value: string,
    private readonly handlers: readonly AttributeHandler[] = [],
  ) { super(); }

  protected override apply(document: SvgDocument): string {
    const shape = document.find(this.id);
    const target = Object.freeze({ id: shape.id, tag: shape.tag, kind: shape.kind });
    const matches = this.handlers.filter((handler) => {
      const hit = handler.handles(target, this.name);
      if (typeof hit !== "boolean") throw new Error(`invalid attribute match: ${this.id}.${this.name}`);
      return hit;
    });
    if (matches.length > 1) throw new Error(`ambiguous attribute: ${this.id}.${this.name}`);
    if (matches[0]) {
      const result = matches[0].apply(shape, this.name, this.value);
      if (typeof result?.message !== "string" || typeof result.undo !== "string") {
        throw new Error(`invalid attribute result: ${this.id}.${this.name}`);
      }
      this.undoMessage = result.undo;
      return result.message;
    }
    const previous = shape.inspect();
    const oldValue = this.name === "text" ? previous.text : previous.attributes[this.name];
    shape.set(this.name, this.value);
    const prefix = `${shape.tag}#${this.id}`;
    this.undoMessage = oldValue === undefined
      ? `${prefix} restored: ${this.name} unset`
      : `${prefix} restored: ${this.name}=${JSON.stringify(oldValue)}`;
    return `${prefix} updated: ${this.name}=${this.name === "text" ? JSON.stringify(this.value) : this.value}`;
  }
}
