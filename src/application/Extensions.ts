import type { Shape } from "../domain/Shape.js";
import type { ShapeRecord } from "../domain/ShapeRecord.js";
import type { LineResult } from "./LineExecutor.js";

export interface ShapeProvider {
  readonly syntax: string;
  readonly element?: string;
  create(id: string, parameters: readonly string[]): Shape;
  read(id: string, record: ShapeRecord, children: readonly Shape[]): Shape;
}

export interface CommandArguments {
  readonly tokens: readonly { readonly value: string; readonly quoted: boolean }[];
  count(minimum: number, maximum?: number): this;
  at(index: number): string;
  values(): string[];
}

export interface Command {
  readonly syntax: string;
  readonly withoutDocument: boolean;
  run(args: CommandArguments): LineResult | Promise<LineResult>;
}

export interface TreeRow {
  readonly kind: string;
  readonly id?: string;
  readonly record: ShapeRecord;
  readonly saved?: ShapeRecord;
}

export interface TreeDecorator {
  suffix(row: TreeRow): string;
}

export interface AttributeHandler {
  handles(target: Pick<Shape, "id" | "kind" | "tag">, attribute: string): boolean;
  apply(target: Shape, attribute: string, value: string): { message: string; undo: string };
}

export interface Extensions {
  shapes: ShapeProvider;
  commands: Command;
  decorators: TreeDecorator;
  attributes: AttributeHandler;
}
export type Category = keyof Extensions;
export type Manifest = Partial<Record<Category, readonly string[]>>;
export type Options = Readonly<Record<string, unknown>>;

export interface PluginContext {
  register<K extends Category>(category: K, name: string, extension: Extensions[K]): void;
  document(): ShapeRecord;
}

export interface Plugin {
  activate(context: PluginContext, options: Options): void | Promise<void>;
}
