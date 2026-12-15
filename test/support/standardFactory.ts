import { Registry } from "../../src/application/Registry.js";
import { ShapeFactory } from "../../src/application/ShapeFactory.js";
import { StandardShapes } from "../../src/builtins/StandardShapes.js";

export function standardFactory(): ShapeFactory {
  const registry = new Registry();
  StandardShapes.register(registry);
  return new ShapeFactory(registry);
}
