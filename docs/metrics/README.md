# CLI 度量 · final → p2

统计两个 Git 版本的 `src/` 和 `plugins/` 运行时 TypeScript 源文件。按物理行计数，计入文件内部空行和注释。
装配处为 `src/bootstrap/`，插件为 `src/builtins/` 和 `plugins/`，其余 `src/` 归入内核。测试、依赖、构建产物和度量脚本单独排除。VS Code 扩展位于独立仓库。

圈复杂度 CC 由 Babel TypeScript 语法树计算。每个有实现的函数或方法（含回调）计 1，if、循环、非默认 case、catch、三元表达式和短路逻辑运算各加 1。文件值为上述各项之和。

| 类别 | final 行数 | p2 行数 | 行数增量 | final CC | p2 CC | CC 增量 |
|---|---:|---:|---:|---:|---:|---:|
| 内核 | 1528 | 1499 | -29 | 430 | 428 | -2 |
| 装配处 | 20 | 214 | 194 | 2 | 63 | 61 |
| 插件 | 0 | 459 | 459 | 0 | 121 | 121 |
| 合计 | 1548 | 2172 | 624 | 432 | 612 | 180 |

| 文件 | 职责 | 类别 | final 行 | p2 行 | final CC | p2 CC | ΔCC |
|---|---|---|---:|---:|---:|---:|---:|
| `plugins/box-label/BoxLabelPlugin.ts` | 按领域类型追加 (box) | 插件 | 0 | 13 | 0 | 3 | 3 |
| `plugins/box/Box.ts` | 复合分组、必要部件保护与深复制 | 插件 | 0 | 52 | 0 | 17 | 17 |
| `plugins/box/BoxAttributes.ts` | 转发填色与标题修改 | 插件 | 0 | 26 | 0 | 8 | 8 |
| `plugins/box/BoxPlugin.ts` | 注册复合图形及属性处理器 | 插件 | 0 | 12 | 0 | 1 | 1 |
| `plugins/box/BoxProvider.ts` | 创建和读回带标题矩形 | 插件 | 0 | 30 | 0 | 4 | 4 |
| `plugins/dir/DirCommand.ts` | 目录排序与格式化 | 插件 | 0 | 30 | 0 | 13 | 13 |
| `plugins/dir/DirPlugin.ts` | 注入目录适配器并注册命令 | 插件 | 0 | 11 | 0 | 1 | 1 |
| `plugins/dir/Directory.ts` | 目录访问接口 | 插件 | 0 | 9 | 0 | 0 | 0 |
| `plugins/dir/NodeDirectory.ts` | 适配 Node 目录读取 API | 插件 | 0 | 11 | 0 | 3 | 3 |
| `plugins/modified-star/ModifiedStarPlugin.ts` | 比较保存快照并标注子树差异 | 插件 | 0 | 24 | 0 | 12 | 12 |
| `plugins/stats/StatsCommand.ts` | 按深度优先顺序统计图形 | 插件 | 0 | 29 | 0 | 7 | 7 |
| `plugins/stats/StatsPlugin.ts` | 注册统计命令 | 插件 | 0 | 10 | 0 | 1 | 1 |
| `src/application/EditorSession.ts` | 文档、历史和查询协调 | 内核 | 135 | 158 | 36 | 45 | 9 |
| `src/application/Extensions.ts` | 扩展点和插件公开契约 | 内核 | 0 | 58 | 0 | 0 | 0 |
| `src/application/HistoryManager.ts` | 编辑历史和 IO 屏障 | 内核 | 50 | 50 | 9 | 9 | 0 |
| `src/application/Inspection.ts` | 查询结果类型 | 内核 | 10 | 10 | 0 | 0 | 0 |
| `src/application/LineExecutor.ts` | 行执行协议 | 内核 | 9 | 9 | 0 | 0 | 0 |
| `src/application/Registry.ts` | 分类存储及原子合并扩展 | 内核 | 0 | 48 | 0 | 24 | 24 |
| `src/application/ShapeFactory.ts` | 图形创建与读回分派 | 内核 | 88 | 37 | 39 | 14 | -25 |
| `src/application/commands/AddToCommand.ts` | 调整归属 | 内核 | 19 | 19 | 5 | 5 | 0 |
| `src/application/commands/BackCommand.ts` | 置后 | 内核 | 5 | 5 | 1 | 1 | 0 |
| `src/application/commands/CreateCommand.ts` | 新建图形 | 内核 | 20 | 20 | 3 | 3 | 0 |
| `src/application/commands/DeleteCommand.ts` | 删除子树 | 内核 | 14 | 14 | 3 | 3 | 0 |
| `src/application/commands/EditCommand.ts` | 编辑快照事务与撤销重做 | 内核 | 39 | 39 | 9 | 9 | 0 |
| `src/application/commands/FrontCommand.ts` | 置前 | 内核 | 5 | 5 | 1 | 1 | 0 |
| `src/application/commands/GroupCommand.ts` | 按序成组 | 内核 | 33 | 33 | 16 | 16 | 0 |
| `src/application/commands/MoveCommand.ts` | 平移 | 内核 | 14 | 14 | 2 | 2 | 0 |
| `src/application/commands/OrderCommand.ts` | 同级重排 | 内核 | 15 | 15 | 5 | 5 | 0 |
| `src/application/commands/ScaleCommand.ts` | 缩放 | 内核 | 13 | 13 | 2 | 2 | 0 |
| `src/application/commands/SetCommand.ts` | 属性设置 | 内核 | 18 | 39 | 5 | 11 | 6 |
| `src/application/commands/UngroupCommand.ts` | 解散容器 | 内核 | 17 | 18 | 4 | 5 | 1 |
| `src/application/ports/FileStore.ts` | 文件访问端口 | 内核 | 4 | 4 | 0 | 0 | 0 |
| `src/application/ports/SvgDecoder.ts` | SVG 解码端口 | 内核 | 10 | 10 | 0 | 0 | 0 |
| `src/application/ports/SvgEncoder.ts` | SVG 编码端口 | 内核 | 5 | 5 | 0 | 0 | 0 |
| `src/bootstrap/CodePlugins.ts` | 代码装配清单 | 装配处 | 0 | 19 | 0 | 0 | 0 |
| `src/bootstrap/EditorHost.ts` | 组装会话、注册表和适配器 | 装配处 | 0 | 27 | 0 | 3 | 3 |
| `src/bootstrap/Main.ts` | 选择启动方式并运行 REPL | 装配处 | 20 | 19 | 2 | 7 | 5 |
| `src/bootstrap/loader/PluginLoader.ts` | 解析模块、校验清单和提交注册 | 装配处 | 0 | 149 | 0 | 53 | 53 |
| `src/builtins/CliCommands.ts` | 内置命令语法和执行绑定 | 插件 | 0 | 137 | 0 | 29 | 29 |
| `src/builtins/StandardShape.ts` | 标准图形创建和导入 | 插件 | 0 | 33 | 0 | 13 | 13 |
| `src/builtins/StandardShapes.ts` | 注册六个标准图形提供者 | 插件 | 0 | 32 | 0 | 9 | 9 |
| `src/cli/Arguments.ts` | 命令参数计数与访问 | 内核 | 20 | 20 | 8 | 8 | 0 |
| `src/cli/CliCommands.ts` | 内置命令语法和执行绑定 | 内核 | 142 | 0 | 29 | 0 | -29 |
| `src/cli/CommandDispatcher.ts` | 命令查找、前置条件与异常转换 | 内核 | 39 | 46 | 12 | 21 | 9 |
| `src/cli/Repl.ts` | 逐行执行、输出和中断处理 | 内核 | 47 | 47 | 12 | 12 | 0 |
| `src/cli/ShowPrinter.ts` | 属性列表排版 | 内核 | 11 | 11 | 3 | 3 | 0 |
| `src/cli/Tokenizer.ts` | 逐行分词与引号处理 | 内核 | 40 | 40 | 12 | 12 | 0 |
| `src/cli/TreePrinter.ts` | 树线排版 | 内核 | 17 | 17 | 5 | 5 | 0 |
| `src/domain/Circle.ts` | Circle 图形模型与行为 | 内核 | 15 | 15 | 3 | 3 | 0 |
| `src/domain/Ellipse.ts` | Ellipse 图形模型与行为 | 内核 | 17 | 17 | 3 | 3 | 0 |
| `src/domain/Group.ts` | 组合结构与递归变换 | 内核 | 52 | 54 | 15 | 16 | 1 |
| `src/domain/Line.ts` | Line 图形模型与行为 | 内核 | 17 | 17 | 3 | 3 | 0 |
| `src/domain/NumberValue.ts` | 数值约束与格式化 | 内核 | 24 | 24 | 10 | 10 | 0 |
| `src/domain/Rect.ts` | Rect 图形模型与行为 | 内核 | 17 | 17 | 3 | 3 | 0 |
| `src/domain/Shape.ts` | 图形公共属性和几何行为 | 内核 | 141 | 145 | 40 | 42 | 2 |
| `src/domain/ShapeId.ts` | 标识符校验 | 内核 | 6 | 6 | 3 | 3 | 0 |
| `src/domain/ShapeRecord.ts` | 树形读写记录 | 内核 | 6 | 6 | 0 | 0 | 0 |
| `src/domain/SvgDocument.ts` | 画布、全局索引和快照 | 内核 | 155 | 155 | 45 | 45 | 0 |
| `src/domain/Text.ts` | Text 图形模型与行为 | 内核 | 27 | 27 | 7 | 7 | 0 |
| `src/domain/Transform.ts` | 变换解析与坐标换算 | 内核 | 65 | 65 | 19 | 19 | 0 |
| `src/infrastructure/NodeFileStore.ts` | Node 文件读写 | 内核 | 26 | 26 | 5 | 5 | 0 |
| `src/infrastructure/SvgReader.ts` | XML 解析、补 ID 与校验 | 内核 | 92 | 92 | 43 | 43 | 0 |
| `src/infrastructure/SvgWriter.ts` | SVG 序列化与转义 | 内核 | 29 | 29 | 10 | 10 | 0 |
