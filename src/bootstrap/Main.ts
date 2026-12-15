import { Repl } from "../cli/Repl.js";
import { EditorHost } from "./EditorHost.js";

class Main {
  static async run(args: string[]): Promise<void> {
    const host = new EditorHost();
    if (!args.length) {
      const { codePlugins } = await import("./CodePlugins.js");
      for (const installation of codePlugins) await host.loader.install(installation);
    } else if (args[0] === "--config" && args.length === 2) {
      await host.loader.configure(args[1]!);
    } else if (args[0] !== "--builtins" || args.length !== 1) {
      console.error("error: invalid plugin config");
    }
    await new Repl(host.dispatcher).run();
  }
}

await Main.run(process.argv.slice(2));
