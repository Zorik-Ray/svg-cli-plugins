# Lab 1 Phase 2 · CLI 插件式重构

[验收指南](acceptance.md) · [完整会话](transcript/) · [文件清单与度量](../docs/metrics/README.md) · [Phase 1 原报告](phase1.md)

本仓库交付任务书第二部分。以 `final`（`ad72066`）为基线。交接提交 `9e08f61` 已具备框架、内置能力、命令插件与双装配。接手后新增复合图形、属性语义与树标签，完成两条独立接入路径、集成回放和历史核验。最终共 74 项自动测试通过。

## 1. 架构如何变化

**Phase 1** 的命令绑定与命令行放在一起，图形工厂掌握具体图形构造规则。创建和导入共享工厂。[PlantUML 图源](architecture.puml)

![Phase 1 模块依赖图](architecture.png)

**Phase 2** 将选择实现的责任交给宿主。绿色节点为内核声明的接口，空心三角从具体实现指向接口。橙色节点负责装配、加载和注册。图中聚焦四个扩展点，文件端口和文档历史沿用原设计。[PlantUML 图源](phase2.puml)

![Phase 2 宿主与四个扩展点](phase2.png)

从 `9e08f61` 到 `p2`，`src/` 下只有组合根 [CodePlugins.ts](../src/bootstrap/CodePlugins.ts) 发生变化。`box` 对文档的约束通过 Group 的公开方法和重写点实现，旧插件无需识别新包。

## 2. 扩展点清单

契约集中在 [Extensions.ts](../src/application/Extensions.ts)。[EditorHost](../src/bootstrap/EditorHost.ts) 装配基础能力。插件经 PluginContext.register 提交实例。[Registry.register](../src/application/Registry.ts) 检查名称、必需方法与元数据，非法实现报告 `invalid extension: <category>/<name>`，同类同名报告 `duplicate registration: <category>/<name>`。

| 扩展点 | 调用位置与职责 | 已有实现 | 禁用与违约行为 |
|---|---|---|---|
| ShapeProvider | [ShapeFactory.create / fromRecord](../src/application/ShapeFactory.ts) 创建和读回 | StandardShapes 注册 rect、circle、ellipse、line、text、g，BoxProvider 注册 box | 缺包时创建报 unknown shape type，带标记的 g 按普通组读取。ID 或 kind 错误报 invalid shape from provider，标签不符报 invalid SVG element |
| Command | [CommandDispatcher.execute](../src/cli/CommandDispatcher.ts) 查询名称并调用 run，syntaxes 生成帮助 | CliCommands、StatsCommand、DirCommand | 禁用后从 help 消失，调用报 unknown command。插件返回值不合法报 invalid command result |
| AttributeHandler | [SetCommand.apply](../src/application/commands/SetCommand.ts) 匹配并执行属性语义 | BoxAttributes 的 fill、label | 无命中走旧白名单，未定义报 unknown attribute。非布尔匹配、非字符串反馈、多命中分别报 invalid attribute match、invalid attribute result、ambiguous attribute |
| TreeDecorator | [EditorSession.tree](../src/application/EditorSession.ts) 向每行传入类型、当前记录及保存点，并拼接 suffix | BoxLabelPlugin、ModifiedStarPlugin | 无标签时保留原行，没有多余空格。非字符串或含换行报 invalid tree suffix |

## 3. 运行与装配

在仓库根目录用 Node.js 24 执行 `npm ci`、`npm test`。可选启动方式如下。

| 用途 | 命令 |
|---|---|
| A 代码装配 | `node dist/src/bootstrap/Main.js` |
| B 配置装配 | `node dist/src/bootstrap/Main.js --config plugins.config.json` |
| 仅内置能力 | `node dist/src/bootstrap/Main.js --builtins` |

方式 A 在 CodePlugins.ts 导入包清单及默认实例，修改后重新构建。方式 B 从 [配置](../plugins.config.json) 的 plugins 数组按序加载包。相对路径从配置所在目录解析，包名走 Node createRequire.resolve。包的 main 指向编译产物，清单取自安装目录。enabled 默认为 true，false 完全跳过。options 为对象，省略时以 `{}` 传入 `activate(ctx, options)`。只加载可信插件。

```json
{
  "plugins": [
    { "module": "./plugins/box", "options": {} },
    { "module": "./plugins/box-label" },
    { "module": "./plugins/modified-star", "enabled": false }
  ]
}
```

例如 [box 清单](../plugins/box/package.json) 声明 `shapes: ["box"]`、`attributes: ["box-attributes"]`。两种方式都通过 [PluginLoader.install](../src/bootstrap/loader/PluginLoader.ts) 校验，插件内部无需区分入口。

## 4. 设计模式与具体调用

- **命令模式**将参数约束和执行行为放入命令。查询直接返回 LineResult，编辑经 EditorSession 提交 EditCommand，由 HistoryManager 管理撤销和重做。
- **组合模式**让 Box 继承 Group。移动和缩放沿子树递归。Box.clone 深复制后重新绑定必要部件，防止撤销之后修改到旧快照。
- **装饰器模式**用一组有序的后缀实现组合行为。与经典逐层包裹同一对象的方式相比，这里缩小到行尾扩展，标签不持有彼此，也无需复制 TreePrinter 的树线逻辑。
- **开闭原则**可通过 [A 提交](https://github.com/Zorik-Ray/svg-cli-plugins/commit/36d9930) 和 [B 提交](https://github.com/Zorik-Ray/svg-cli-plugins/commit/beff084) 核验。扩展点固定后，新增语义只需提供实现并选择装配入口。

### 目录适配器与统计

[StatsCommand](../plugins/stats/StatsCommand.ts) 通过文档记录依次访问画布子树，`g` 计入容器，按首次出现顺序累计叶子。[DirCommand](../plugins/dir/DirCommand.ts) 是适配器模式的客户端。目标接口 `Directory` 提供 `cwd()` 与 `list(path)`，[NodeDirectory](../plugins/dir/NodeDirectory.ts) 把 `process.cwd()` 和 `readdir` 的 `Dirent` 转成命令需要的名称与目录标志。目录在前，各组按字符串升序排列，保留隐藏项，符号链接等特殊项按 `[FILE]` 显示。两个命令都跳过编辑历史。

DirCommand 负责排序、标记与错误消息。NodeDirectory 只转换外部接口。失败时输出 `error: cannot read directory: <path>`，后续命令仍能运行。测试替身可替换目标接口以稳定复现读取失败。box 序列化为 g，stats 自然计入容器并继续遍历其叶子。

## 5. 架构决策记录

### ADR 1 · 注册事务

- **背景与备选**：插件可能注册到一半抛错。可直接写入后撤销，也可先暂存整包。
- **决策与理由**：先检查全部配置结构，按顺序加载。每个包使用独立 Registry，activate 成功后按类别和名称集合比较 contributes，缺省类别为空。只有激活结束后才能核对全部实际贡献。
- **影响**：失败丢弃本包，保留先前成功的包并继续。配置损坏只启用内置能力。注册回滚不隔离外部副作用。入口存在但依赖缺失按激活失败报告。[异常测试](../test/integration/Loader.test.ts)

### ADR 2 · 属性事务与次序

- **背景与备选**：一个属性可能修改多个部件。多重命中可按优先级选择、串联或拒绝。
- **决策与理由**：按注册序对冻结的 id、tag、kind 调用纯读 handles。多重命中拒绝，避免装载顺序改变语义。唯一命中用公开方法 paint、rename 修改部件，返回 message 和 undo。失败不走白名单兜底。
- **影响**：EditCommand 保存整份文档的前后快照，失败恢复前态，HistoryManager 在成功后才更新栈。一次 set 可整体撤销和重做，代价是每次编辑的快照空间随文档增长。[多部件及失败测试](../test/application/Extensions.test.ts)

### ADR 3 · 复合图形与降级

- **背景与备选**：无插件和损坏文件都可能无法恢复专用语义。一律降级会隐藏损坏，一律拒绝会阻碍跨环境浏览。
- **决策与理由**：以 `<g data-kind="box">` 表示容器，要求直接子项 `<id>-rect` 为 Rect、`<id>-label` 为 Text。矩形默认 `#4a90d9`，标题位置为 `(x+20, y+h/2+5)`。缺插件保留普通 g 及子树，已安装时部件缺失或类型错误拒绝整次读入。重复 ID 始终拒绝。
- **影响**：SvgDocument.insert 在写入前核对整棵子树。支持嵌套、整组移动和删除，禁止解组。Box.removeChild 拒绝必要部件脱离，包括经由分组、移入别组或先摘除再排序的 front/back。普通组降级后不提供专用属性与部件保护。[边界测试](../test/plugins/Box.test.ts)

### ADR 4 · 保存点和标签顺序

- **背景与备选**：记录编辑发生次数容易实现，但撤销到已保存内容时会留下误导性的星号。
- **决策与理由**：比较当前与保存点的子树，按标签、文本、属性值和子项次序判等，忽略属性排列。新建节点立即标星，子树差异向祖先传播至画布。节点自身内容不变而只改变同级顺序时，标记其父级和祖先。
- **影响**：init、成功 read 和 save 建立基线，保存失败不变。undo 回到保存点消星，redo 后恢复。会话提供 saved，插件不保存全局状态。深链可能重复遍历。按注册序用单个空格拼接，默认 `g#n1 (box) *`。[状态测试](../test/plugins/ModifiedStar.test.ts)

## 6. 度量与评价

[逐文件报告与职责](../docs/metrics/README.md) 由 [脚本](../scripts/metrics.mjs) 对 Git 历史中的 TypeScript AST 统计。CLI 总行数从 1548 增至 2172，圈复杂度总和从 432 增至 612。内核减少 29 行、复杂度下降 2；装配处增加 194 行、复杂度增加 61；插件增加 459 行、复杂度增加 121。

新增复杂度集中在插件及装配边界。例如 PluginLoader 的复杂度 53 包括路径解析、清单检查和错误恢复。Phase 1 的内置命令和图形在重构后归入插件，因此分类变化包含代码迁移。内核净下降不代表每个类都简化了。更直接的证据是接手阶段未修改内核、加载器、统计与目录插件。

## 7. AI 协作核查

复核 AI 生成的 `stats` 测试时，初版预期把 `rect` 放在 `text` 前。按嵌套树实际子节点顺序核对后，修正为 `circle`、`text`、`rect`，并用 `back` 验证重排后的首次出现顺序。核验配置装配时，另用 `main` 指向包外编译目录的测试包，验证加载器以安装目录的清单为准。

接手时比对两个同名近似仓库的远端地址、提交和权限，最终以本仓库的 `9e08f61` 为起点。星号测试初稿在 init 后调用无参数 save，实际触发的是缺少源路径。检查 EditorSession 和原有文件测试后改为显式传入文件名，并断言写入失败后树与撤销行为保持不变。
