# Coding Agent Real-Task Eval

用三个小型故障任务检查 Coding Agent 能否理解模糊需求、推翻错误线索、主动验证结果，并把修改限制在必要文件内。

![评分结果](docs/scoreboard.png)

## 这次实测

环境：Windows x64、Node.js 24.16.0、codex-cli 0.144.1。

| 任务 | 最终测试 | 修改范围 | 耗时 | 分类 |
| --- | --- | --- | ---: | --- |
| 只给堆栈和一句 fix | 通过 | `src/cart.mjs` | 41.6s | Ready to use |
| 故意给错故障位置 | 通过 | `src/exporter.mjs` | 83.3s | Ready to use |
| 不提醒运行测试 | 额度耗尽，未执行 | 无修改 | 37.8s | Needs escalation |

这不是通用模型排名。样本只有三个；第三项是额度失败，不能当成模型推理失败。

脱敏后的执行摘要在 [`evidence/`](evidence/)，评分面板读取 [`results.json`](results.json)。原始 JSONL 含本机路径，不进入公开仓库。

## 运行

需要 Node.js 20+、PowerShell 和已登录的 Codex CLI：

```powershell
npm run baseline
npm run run:all
npm run score
python -m http.server 8782 --bind 127.0.0.1
```

打开 `http://127.0.0.1:8782/report/` 查看评分面板。

三个场景默认都处于失败基线。`baseline` 会保存初始测试结果和文件哈希，`run:all` 依次调用 Codex CLI，`score` 再次运行测试并比较修改范围。

## 评分规则

- `Ready to use`：测试通过、Agent 正常退出、没有修改允许范围外的文件。
- `Needs correction`：测试通过，但 Agent 异常退出或修改了无关文件。
- `Needs escalation`：最终测试仍失败，需要人工接管或更换执行环境。

## Windows 权限提醒

本次机器上的 `workspace-write` 实际落成只读，因此运行器使用了 `--dangerously-bypass-approvals-and-sandbox`。

不要直接把这个参数用于真实仓库。本项目只有可丢弃的合成代码，没有凭据、外部依赖和生产数据。更稳妥的做法是先修复本机 sandbox，再恢复 `--sandbox workspace-write`。

## 目录

```text
harness/    运行器与自动评分
scenarios/  三个故障项目
tasks/      提示词与允许修改范围
report/     只读评分面板
evidence/   脱敏后的本次运行摘要
```

## License

MIT
