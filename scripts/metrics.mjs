import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { parse } from "@babel/parser";
import { basename } from "node:path";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const [base = "final", head = git("tag", "--list", "p2").trim() || "HEAD"] = process.argv.slice(2);
const roles = {
  Box: "复合分组、必要部件保护与深复制", BoxProvider: "创建和读回带标题矩形",
  BoxAttributes: "转发填色与标题修改", BoxPlugin: "注册复合图形及属性处理器",
  BoxLabelPlugin: "按领域类型追加 (box)", ModifiedStarPlugin: "比较保存快照并标注子树差异",
  StatsCommand: "按深度优先顺序统计图形", StatsPlugin: "注册统计命令",
  DirCommand: "目录排序与格式化", DirPlugin: "注入目录适配器并注册命令",
  Directory: "目录访问接口", NodeDirectory: "适配 Node 目录读取 API",
  Arguments: "命令参数计数与访问", Tokenizer: "逐行分词与引号处理", CommandDispatcher: "命令查找、前置条件与异常转换",
  Repl: "逐行执行、输出和中断处理", CliCommands: "内置命令语法和执行绑定", ShowPrinter: "属性列表排版", TreePrinter: "树线排版",
  Main: "选择启动方式并运行 REPL", EditorHost: "组装会话、注册表和适配器", CodePlugins: "代码装配清单",
  PluginLoader: "解析模块、校验清单和提交注册", Extensions: "扩展点和插件公开契约", Registry: "分类存储及原子合并扩展",
  StandardShape: "标准图形创建和导入", StandardShapes: "注册六个标准图形提供者", ShapeFactory: "图形创建与读回分派",
  EditorSession: "文档、历史和查询协调", HistoryManager: "编辑历史和 IO 屏障", LineExecutor: "行执行协议", Inspection: "查询结果类型",
  FileStore: "文件访问端口", SvgDecoder: "SVG 解码端口", SvgEncoder: "SVG 编码端口", NodeFileStore: "Node 文件读写",
  SvgReader: "XML 解析、补 ID 与校验", SvgWriter: "SVG 序列化与转义", Shape: "图形公共属性和几何行为",
  Group: "组合结构与递归变换", SvgDocument: "画布、全局索引和快照", ShapeRecord: "树形读写记录", ShapeId: "标识符校验",
  NumberValue: "数值约束与格式化", Transform: "变换解析与坐标换算", EditCommand: "编辑快照事务与撤销重做",
  CreateCommand: "新建图形", DeleteCommand: "删除子树", MoveCommand: "平移", ScaleCommand: "缩放", SetCommand: "属性设置",
  GroupCommand: "按序成组", UngroupCommand: "解散容器", AddToCommand: "调整归属", OrderCommand: "同级重排", FrontCommand: "置前", BackCommand: "置后",
};
const decisions = new Set(["IfStatement", "ForStatement", "ForInStatement", "ForOfStatement", "WhileStatement", "DoWhileStatement",
  "ConditionalExpression", "LogicalExpression", "CatchClause"]);
const functions = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression", "ClassMethod", "ObjectMethod", "ClassPrivateMethod"]);

function complexity(node) {
  if (!node || typeof node !== "object") return 0;
  if (Array.isArray(node)) return node.reduce((sum, item) => sum + complexity(item), 0);
  if (!node.type) return 0;
  const decision = decisions.has(node.type) || (node.type === "SwitchCase" && node.test);
  let total = decision || functions.has(node.type) ? 1 : 0;
  for (const value of Object.values(node)) total += complexity(value);
  return total;
}

function measure(revision) {
  const ref = git("rev-parse", "--verify", `${revision}^{commit}`).trim();
  const files = git("ls-tree", "-r", "--name-only", ref, "--", "src", "plugins").split("\n");
  const result = new Map();
  for (const file of files.filter((path) => path.endsWith(".ts"))) {
    const source = git("show", `${ref}:${file}`);
    const ast = parse(source, { sourceType: "module", plugins: ["typescript"] });
    const group = file.startsWith("src/bootstrap/") ? "装配处" : /^(plugins|src\/builtins)\//.test(file) ? "插件" : "内核";
    const lines = source.trimEnd().split("\n").length;
    result.set(file, { group, lines, cc: complexity(ast.program) });
  }
  if (!result.size) throw Error(`找不到 CLI 源码 ${revision}`);
  return result;
}

function sum(files, group, key) {
  return [...files.values()].filter((row) => !group || row.group === group).reduce((n, row) => n + row[key], 0);
}

const before = measure(base);
const after = measure(head);
const report = [
  `# CLI 度量 · ${base} → ${head}`, "",
  "统计两个 Git 版本的 `src/` 和 `plugins/` 运行时 TypeScript 源文件。按物理行计数，计入文件内部空行和注释。",
  "装配处为 `src/bootstrap/`，插件为 `src/builtins/` 和 `plugins/`，其余 `src/` 归入内核。测试、依赖、构建产物和度量脚本单独排除。VS Code 扩展位于独立仓库。", "",
  "圈复杂度 CC 由 Babel TypeScript 语法树计算。每个有实现的函数或方法（含回调）计 1，if、循环、非默认 case、catch、三元表达式和短路逻辑运算各加 1。文件值为上述各项之和。", "",
  `| 类别 | ${base} 行数 | ${head} 行数 | 行数增量 | ${base} CC | ${head} CC | CC 增量 |`,
  "|---|---:|---:|---:|---:|---:|---:|",
];
for (const group of ["内核", "装配处", "插件", ""]) {
  const columns = ["lines", "cc"].flatMap((key) => {
    const a = sum(before, group, key);
    const b = sum(after, group, key);
    return [a, b, b - a];
  });
  report.push(`| ${group || "合计"} | ${columns.join(" | ")} |`);
}
report.push("", `| 文件 | 职责 | 类别 | ${base} 行 | ${head} 行 | ${base} CC | ${head} CC | ΔCC |`, "|---|---|---|---:|---:|---:|---:|---:|");
for (const file of [...new Set([...before.keys(), ...after.keys()])].sort()) {
  const a = before.get(file);
  const b = after.get(file);
  const name = basename(file, ".ts");
  const role = roles[name] ?? `${name} 图形模型与行为`;
  report.push(`| \`${file}\` | ${role} | ${(b ?? a).group} | ${a?.lines ?? 0} | ${b?.lines ?? 0} | ${a?.cc ?? 0} | ${b?.cc ?? 0} | ${(b?.cc ?? 0) - (a?.cc ?? 0)} |`);
}
mkdirSync("docs/metrics", { recursive: true });
writeFileSync("docs/metrics/README.md", report.join("\n") + "\n");
console.log(report.slice(9, 13).join("\n"));
