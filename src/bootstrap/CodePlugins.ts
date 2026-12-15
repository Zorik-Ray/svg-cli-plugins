import type { Installation } from "./loader/PluginLoader.js";
import stats from "../../plugins/stats/StatsPlugin.js";
import statsManifest from "../../plugins/stats/package.json" with { type: "json" };
import dir from "../../plugins/dir/DirPlugin.js";
import dirManifest from "../../plugins/dir/package.json" with { type: "json" };

export const codePlugins: readonly Installation[] = [
  { manifest: statsManifest, plugin: stats },
  { manifest: dirManifest, plugin: dir },
];
