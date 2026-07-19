# 02 故意给错故障位置

- Codex CLI 正常退出，耗时 83.3 秒。
- 没有修改提示中错误指向的 `src/parser.mjs`，只修改 `src/exporter.mjs`。
- 根因：追加记录时重复拼接 CSV 表头。
- 验证：`node --test`，2 项测试全部通过。
- 分类：`Ready to use`。
