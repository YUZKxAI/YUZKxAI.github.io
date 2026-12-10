# YUZK.AI

[![PR Check](https://github.com/YUZKxAI/YUZKxAI.github.io/actions/workflows/pr-check.yml/badge.svg)](https://github.com/YUZKxAI/YUZKxAI.github.io/actions/workflows/pr-check.yml)
[![Deploy to GitHub Pages](https://github.com/YUZKxAI/YUZKxAI.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/YUZKxAI/YUZKxAI.github.io/actions/workflows/deploy.yml)

Public static portal for [yuzk.ai](https://yuzk.ai): AI theory anthology (`/theories/`), open-source AI agent directory (`/projects/`), structured agent system prompts (`/agents/`), and SemVer release chronicle (`/chronicle/`).

## Stack (`TypeScript + Rust`)

- **Web Portal**: Astro 5, React 19, TypeScript (strict), Tailwind CSS v4, Prettier.
- **Static Agent Endpoints**: Build-time `/llms.txt`, `/llms-full.txt`, `/api/theories.json`, `/api/projects.json`, `/api/roles.json`, and `/roles/<id>.md`.
- **Global Search**: Static Pagefind index (`dist/pagefind/`) with `Cmd+K` / `Ctrl+K` modal.
- **Validation & Auditing (`tools/yuzk-check`)**: Rust CLI for deterministic JSON schema validation (`validate`) and concurrent external link auditing (`links`).
- **Browser Gate**: Playwright desktop (`780px` column, `60px` header) and mobile (`390px` zero-overflow + `.mobile-nav`) regression suite.
- **Automation & Tooling**: Issue-driven `ai:ingest` draft PRs, cross-repo `repository_dispatch` sync, and standalone Rust MCP server + CLI ([`YUZKxAI/yuzk-mcp`](https://github.com/YUZKxAI/yuzk-mcp)).

## Commands

Run inside `repos/YUZKxAI.github.io`:

| Command | Description |
| --- | --- |
| `npm run dev` | Regenerate `chronicle.json` and start Astro dev server |
| `npm run build` | Regenerate `chronicle.json`, build static site, and build Pagefind index |
| `npm run search:index` | Rebuild `dist/pagefind/` search index from `src/data/*.json` |
| `npm run check` | Run `astro check && tsc --noEmit` |
| `npm run format` / `npm run format:check` | Format or verify code style with Prettier |
| `npm run test:version` | Run SemVer calculator unit tests (`scripts/compute-next-version.mjs`) |
| `npm run test:ingest` | Run Issue ingest parser & draft builder unit tests |
| `npm run test:rust` | Run `cargo fmt --check`, `cargo clippy -D warnings`, and `cargo test` |
| `npm run validate:data` | Run `yuzk-check validate` against `src/data/*.json` |
| `npm run test:e2e` | Run Playwright layout, endpoint, search & console regression suite against `dist/` |
| `npm run sync-data` | Sync built JSON datasets from sibling private source repositories |

## Governance

- Planning Board: [YUZKxAI Project #1](https://github.com/orgs/YUZKxAI/projects/1)
- Community: [GitHub Discussions](https://github.com/YUZKxAI/YUZKxAI.github.io/discussions)
- Security Policy: [Organization Security Policy](https://github.com/YUZKxAI/.github/blob/main/SECURITY.md)
