import { EditorSession } from "../application/EditorSession.js";
import { Registry } from "../application/Registry.js";
import { ShapeFactory } from "../application/ShapeFactory.js";
import type { FileStore } from "../application/ports/FileStore.js";
import { CommandDispatcher } from "../cli/CommandDispatcher.js";
import { CliCommands } from "../builtins/CliCommands.js";
import { StandardShapes } from "../builtins/StandardShapes.js";
import { SvgReader } from "../infrastructure/SvgReader.js";
import { SvgWriter } from "../infrastructure/SvgWriter.js";
import { NodeFileStore } from "../infrastructure/NodeFileStore.js";
import { PluginLoader } from "./loader/PluginLoader.js";

export class EditorHost {
  readonly registry = new Registry();
  readonly session: EditorSession;
  readonly dispatcher: CommandDispatcher;
  readonly loader: PluginLoader;

  constructor(files: FileStore = new NodeFileStore(), report: (message: string) => void = console.error) {
    StandardShapes.register(this.registry);
    const factory = new ShapeFactory(this.registry);
    this.session = new EditorSession(factory, new SvgReader(factory), new SvgWriter(), files);
    this.dispatcher = new CommandDispatcher(() => this.session.requireDocument(), this.registry);
    new CliCommands(this.dispatcher, this.session);
    this.loader = new PluginLoader(this.registry, () => this.session.requireDocument().toRecord(), report);
  }
}
