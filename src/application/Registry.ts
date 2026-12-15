import type { Category, Extensions, Manifest } from "./Extensions.js";

export const categories: readonly Category[] = ["shapes", "commands", "decorators", "attributes"];
const methods: Record<Category, string[]> = {
  shapes: ["create", "read"], commands: ["run"], decorators: ["suffix"], attributes: ["handles", "apply"],
};

export class Registry {
  private readonly entries: { [K in Category]: Map<string, Extensions[K]> } = {
    shapes: new Map(), commands: new Map(), decorators: new Map(), attributes: new Map(),
  };

  get<K extends Category>(category: K, name: string): Extensions[K] | undefined {
    return this.entries[category].get(name);
  }

  all<K extends Category>(category: K): Extensions[K][] {
    return [...this.entries[category].values()];
  }

  register<K extends Category>(category: K, name: string, extension: Extensions[K]): void {
    if (!categories.includes(category) || typeof name !== "string" || !name.trim() || !extension ||
        methods[category].some((key) => typeof Reflect.get(extension, key) !== "function") ||
        ((category === "shapes" || category === "commands") && typeof Reflect.get(extension, "syntax") !== "string") ||
        (category === "commands" && typeof Reflect.get(extension, "withoutDocument") !== "boolean")) {
      throw new Error(`invalid extension: ${category}/${name}`);
    }
    if (this.get(category, name)) throw new Error(`duplicate registration: ${category}/${name}`);
    this.entries[category].set(name, extension);
  }

  manifest(): Manifest {
    return Object.fromEntries(categories.map((key) => [key, [...this.entries[key].keys()]]));
  }

  commit(staged: Registry): void {
    for (const category of categories) {
      for (const name of staged.entries[category].keys()) {
        if (this.get(category, name)) throw new Error(`duplicate registration: ${category}/${name}`);
      }
    }
    for (const category of categories) this.merge(category, staged);
  }

  private merge<K extends Category>(category: K, staged: Registry): void {
    for (const [name, value] of staged.entries[category]) this.entries[category].set(name, value);
  }
}
