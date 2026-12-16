# SVG CLI 插件式重构

Lab 1 Phase 2 · 第二部分

SVG 命令行编辑器提供四个扩展点、两种装配方式、`stats`、`dir`、`box` 及两种树标签。`final` 指向 Phase 1 原始提交 `ad72066`，用于回归和度量。

[快速验收](doc/acceptance.md) · [实验报告与接口说明](doc/README.md) · [Phase 1 原版](https://github.com/Zorik-Ray/svg-cli-plugins/tree/final) · [会话样例](doc/transcript/) · [代码度量](docs/metrics/README.md)

## 运行

在仓库根目录使用 Node.js 24 和 npm。`npm test` 会先编译 TypeScript。

```sh
npm ci
npm test
node dist/src/bootstrap/Main.js
```

在交互界面逐行输入以下命令。`dir` 可以在创建文档前使用，`stats` 按深度优先首次遇到的顺序统计叶子。

```text
dir
init
create box n1 120 100 160 60 "开始"
set n1 fill #f5a623
set n1 label "处理数据 v2"
tree
stats
```

最后一行的预期输出为 `rect: 1  text: 1  (total 2, containers 1)`。

| 装配方式 | 构建后在仓库根目录运行 |
|---|---|
| 代码 | `node dist/src/bootstrap/Main.js` |
| 配置 | `node dist/src/bootstrap/Main.js --config plugins.config.json` |
| Phase 1 基线回归 | `node dist/src/bootstrap/Main.js --builtins` |
