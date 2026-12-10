## 关联 Issue
Closes #

## 变更摘要
- 

## 版本递增（SemVer）
合入 `main` 时将按以下优先级自动计算并打上 `vMAJOR.MINOR.PATCH` Tag：
1. **PR Labels（优先）**：`release:major` | `release:minor` | `release:patch` | `release:skip`
2. **PR 标题（兜底）**：
   - `feat!:` / `fix!:` 或正文含 `BREAKING CHANGE:` → `MAJOR` (`vX.0.0`)
   - `feat:` / `milestone:` → `MINOR` (`vX.Y.0`)
   - `fix:` / `perf:` / `refactor:` / `style:` / `content:` → `PATCH` (`vX.Y.Z`)
   - `chore:` / `docs:` / `ci:` / `test:` → 不发版

## 验证清单
- [ ] `npm run check` 通过
- [ ] `npm run build`（含 `chronicle` 生成）通过
