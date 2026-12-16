# CLI 验收记录

[迭代报告与架构图](README.md) · [会话输入及预期输出](transcript/) · [度量清单](../docs/metrics/README.md)

Windows、Node.js 24.24.0，接手时 65 项测试通过，最终 **74 项通过、0 失败、0 跳过**。以下命令从仓库根运行。历史复核需要完整克隆并保留 final、p2 标签。

## 快速复核

```sh
npm ci
npm test
node scripts/verify.mjs
npm run metrics -- final p2
git diff --exit-code -- docs/metrics/README.md
```

`npm test` 会清理构建目录、编译并运行所有测试。`verify.mjs` 独立编译 final，核对基础会话的 stdout 与 stderr，并检查两次接入提交的路径和插件内容。最后一条命令应无输出且退出码为 0。

## 一分钟演示

运行 `node dist/src/bootstrap/Main.js`，以下命令会在当前目录写出 `review-box.svg`，请使用空目录或未占用的文件名。

```text
dir
init
create box n1 120 100 160 60 "开始"
set n1 fill #f5a623
save review-box.svg
set n1 label "处理数据 v2"
stats
tree n1
undo
tree n1
redo
tree n1
```

预期与实测一致。初始化前即可列目录。统计为 `rect: 1  text: 1  (total 2, containers 1)`。三次树标题依次为 `g#n1 (box) *`、`g#n1 (box)`、`g#n1 (box) *`。撤销只恢复标题“开始”，填色保持 `#f5a623`。用 `node dist/src/bootstrap/Main.js --config plugins.config.json` 可复核配置装配。

## 验收表

| 目的 | 操作与测试入口 | 判据 | 实测 |
|---|---|---|---|
| 基线兼容 | [verify.mjs](../scripts/verify.mjs) 执行 cli-1 和 cli-1a | final 与禁用插件的两种方式逐字节一致 | 两组输出和错误流一致，cli-1 包含 [预期的两条错误与一条警告](transcript/cli-1.err) |
| 双装配 | [Transcripts](../test/integration/Transcripts.test.ts) 回放 [流程图 B](transcript/cli-1b.txt) | 输出与 SVG 字节一致 | [输出](transcript/cli-1b.out) 保存 8 个元素，读回统计为 5 个叶子和 3 个容器，还能设置标题 |
| 命令插件 | [Stats](../test/plugins/Stats.test.ts)、[Dir](../test/plugins/Dir.test.ts) | 首次出现顺序、隐藏项、稳定排序、失败恢复 | 测试替身和临时真实目录通过，查询保留历史。双装配回放时目录内容固定，输出存于内存 |
| 复合图形 | [Box](../test/plugins/Box.test.ts) 验证嵌套、移动、删除和坏文件 | 派生 ID 冲突或损坏不能留下半成品 | 创建和读回失败保留原状态，缺包降级为普通 g，必要子部件无法拆出 |
| 属性事务 | [Extensions](../test/application/Extensions.test.ts) 和 Box 测试 | 多命中拒绝，部分写入失败可回滚，每次设置独立撤销 | fill、label 分别可撤销重做，失败前后文档和两栈一致 |
| 标签组合 | [BoxLabel](../test/plugins/BoxLabel.test.ts)、[ModifiedStar](../test/plugins/ModifiedStar.test.ts) 与集成测试 | 独立开关有效，后缀遵循注册序 | 保存点、失败保存、祖先传播和逆序 `* (box)` 均通过 |
| 加载失败 | [Loader](../test/integration/Loader.test.ts) 注入异常包 | 失败隔离，保留前序包并继续 | 缺模块、缺默认导出、清单不符、激活异常、重复注册及坏配置通过。依赖求值错误能与入口缺失区分 |

单独复测可运行 `node --test dist/test/plugins/Box.test.js`，将文件名替换为 Stats、Dir、BoxLabel 或 ModifiedStar 即可。

## 接入证据

交接前的关键提交为框架 `36daea8`、首次度量 `52bb82a`、命令插件 `f722497` 和配置回放 `21c48df`。两次 box 接入共享父提交 `9e08f61`。

| 提交 | 改动范围 |
|---|---|
| [36d9930](https://github.com/Zorik-Ray/svg-cli-plugins/commit/36d9930) | 方式 A 新增 plugins/box，仅修改组合根 CodePlugins.ts |
| [beff084](https://github.com/Zorik-Ray/svg-cli-plugins/commit/beff084) | 方式 B 新增相同包，仅修改 plugins.config.json |
| `d184781` | 合并 A、B，增加流程图 B 的预期输出及双装配、读回测试 |
| `c5b562b`、`92c0fd3` | 分别接入类型与星号标签，更新装配清单、对应测试和树输出 |
| `bb88fa5`、`4d89f00` | 增加历史验证脚本、标签组合测试和自动度量 |

A、B 各自增加同一份 Box.test.ts 与 cli-1b.txt，分别验证插件契约和提供回放输入。包内 package.json 只声明模块入口、类型和贡献项。根依赖及锁文件无变化。

```sh
git diff --name-status 36d9930^ 36d9930
git diff --name-status beff084^ beff084
git diff --exit-code 36d9930 beff084 -- plugins/box
git diff --exit-code 9e08f61 p2 -- src plugins/stats plugins/dir ":(exclude)src/bootstrap/CodePlugins.ts"
git grep -n -E "import|require|switch" p2 -- src/bootstrap/loader
```

检查前两条差异时排除新包目录，第三、四条应无差异。加载器仅按模块信息解析，具体插件列表在组合根或配置文件中。
