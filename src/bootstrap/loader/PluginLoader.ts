import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { ShapeRecord } from "../../domain/ShapeRecord.js";
import type { Manifest, Options, Plugin, PluginContext } from "../../application/Extensions.js";
import { categories, Registry } from "../../application/Registry.js";

interface Package {
  readonly name: string;
  readonly contributes?: Manifest;
}

export interface Installation {
  readonly manifest: Package;
  readonly plugin: Plugin;
  readonly options?: Options;
}

interface Entry {
  readonly module: string;
  readonly enabled?: boolean;
  readonly options?: Options;
}

export class PluginLoader {
  constructor(
    private readonly registry: Registry,
    private readonly document: () => ShapeRecord,
    private readonly report: (message: string) => void,
  ) {}

  async configure(file: string): Promise<void> {
    const path = resolve(file);
    let entries: Entry[];
    try {
      const config = JSON.parse(await readFile(path, "utf8"));
      if (!Array.isArray(config?.plugins) || !config.plugins.every(PluginLoader.validEntry)) {
        throw new Error("invalid plugin config");
      }
      entries = config.plugins;
    } catch {
      this.report("error: invalid plugin config");
      return;
    }
    for (const entry of entries) {
      if (entry.enabled !== false) await this.load(entry, path);
    }
  }

  async install({ manifest, plugin, options = {} }: Installation): Promise<void> {
    const staged = new Registry();
    let registrationError: unknown;
    const context: PluginContext = {
      document: this.document,
      register: (category, name, extension) => {
        try {
          staged.register(category, name, extension);
        } catch (error) {
          registrationError = error;
          throw error;
        }
      },
    };
    try {
      await plugin.activate(context, options);
      if (registrationError) throw registrationError;
      const declared = this.names(manifest.contributes ?? {});
      const registered = this.names(staged.manifest());
      if (JSON.stringify(declared) !== JSON.stringify(registered)) {
        this.report(`error: plugin manifest mismatch: ${manifest.name} (declared: ${declared.join(", ")}, registered: ${registered.join(", ")})`);
        return;
      }
      this.registry.commit(staged);
    } catch (error) {
      this.failed(manifest.name, error);
    }
  }

  private static validEntry(value: Entry): boolean {
    return typeof value?.module === "string" && Boolean(value.module.trim()) &&
      (value.enabled === undefined || typeof value.enabled === "boolean") &&
      (value.options === undefined || (value.options !== null && typeof value.options === "object" && !Array.isArray(value.options)));
  }

  private async load(entry: Entry, config: string): Promise<void> {
    let path: string;
    try {
      path = createRequire(config).resolve(entry.module);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "MODULE_NOT_FOUND") {
        this.report(`error: plugin not found: ${entry.module}`);
      } else this.failed(entry.module, error);
      return;
    }
    let name = entry.module;
    try {
      const manifest = await this.readPackage(dirname(path));
      name = manifest.name ?? name;
      const loaded = await import(pathToFileURL(path).href);
      if (!Object.hasOwn(loaded, "default")) {
        this.report(`error: plugin has no default export: ${entry.module}`);
        return;
      }
      await this.install({ manifest, plugin: loaded.default, options: entry.options });
    } catch (error) {
      this.failed(name, error);
    }
  }

  private async readPackage(directory: string): Promise<Package> {
    try {
      return JSON.parse(await readFile(join(directory, "package.json"), "utf8"));
    } catch (error) {
      const parent = dirname(directory);
      if (parent === directory || (error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      return this.readPackage(parent);
    }
  }

  private names(manifest: Manifest): string[] {
    return categories.flatMap((category) => {
      const names = manifest[category] ?? [];
      if (!Array.isArray(names) || names.some((name) => typeof name !== "string")) {
        throw new Error(`invalid manifest category: ${category}`);
      }
      return [...new Set(names)].sort().map((name) => `${category}/${name}`);
    });
  }

  private failed(name: string, error: unknown): void {
    const reason = (error instanceof Error ? error.message : String(error)).replace(/[\r\n]+/g, " ");
    if (reason.startsWith("duplicate registration:")) this.report(`error: ${reason}`);
    else this.report(`error: plugin failed to activate: ${name} (${reason})`);
  }
}
