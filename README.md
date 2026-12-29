# Hilvanor AI PR Check (QA, Contract & Security + SARIF 2.1.0)

> **3 read-only AI auditors** (`auditor-tests`, `revisor-checkpoint`, `revisor-seguridad`) + **deterministic secret guard** + **SARIF 2.1.0** on every Pull Request.

Catch fake mock tests, broken API/JSON contracts, hallucinated symbols, and leaked secrets **before merge** — without storing your code or API keys.

![Hilvanor PR Check Verdict](./assets/hv-pr-check-verdict.png)

## Quick Start (5 lines)

1. Get a free 3-day `QV_LICENSE_KEY` (no credit card) at **[hilvanor.qualityvanguard.dev/#planes](https://hilvanor.qualityvanguard.dev/#planes)**.
2. Add `QV_LICENSE_KEY` and `LLM_API_KEY` (Gemini, Anthropic, or OpenAI — BYOK) to **Settings → Secrets and variables → Actions**.
3. Create `.github/workflows/hilvanor-pr-check.yml`:

```yaml
name: Hilvanor QA & Security PR Check

on:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:
  contents: read
  pull-requests: write
  security-events: write

jobs:
  hilvanor-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - uses: quality-vanguard-uy/hilvanor-pr-check@v1
        with:
          qv-license-key: ${{ secrets.QV_LICENSE_KEY }}
          llm-api-key: ${{ secrets.LLM_API_KEY }}
          llm-provider: gemini # gemini | anthropic | openai
          lang: en             # en | es | pt
```

## What It Checks on Every PR

- **Deterministic Secret Guard (non-overridable):** blocks hardcoded API keys, tokens, and private keys before they reach `main`.
- **Test Auditor (`auditor-tests`):** flags tautological mock-only tests, missing negative cases, `waitForTimeout`, and `.skip`.
- **Checkpoint / Contract Reviewer (`revisor-checkpoint`):** checks the real `git diff` for mismatched JSON/API contracts, missing env vars, or unbacked symbols.
- **Security Reviewer (`revisor-seguridad`):** inspects SQL/command injection, XSS, and PII exposure in logs or responses.
- **Native GitHub Integration:** posts/updates a clean Markdown verdict table on the PR and uploads **SARIF 2.1.0** directly to **GitHub Code Scanning (Security tab)**.

## Inputs

| Input | Required | Default | Description |
|---|---|---|---|
| `qv-license-key` | **Yes** | — | Your Hilvanor `QV_LICENSE_KEY` (free 3-day trial available). |
| `llm-api-key` | **Yes** | — | Your BYOK API key (`gemini`, `anthropic`, or `openai`). Never stored. |
| `llm-provider` | No | `gemini` | AI provider (`gemini`, `anthropic`, `openai`). |
| `lang` | No | `en` | Language for findings and PR comment (`en`, `es`, `pt`). |
| `base-ref` | No | `origin/<base_ref>` | Base Git ref to diff against. |
| `comment-pr` | No | `true` | Post or update the PR verdict comment. |
| `upload-sarif` | No | `true` | Upload `hilvanor.sarif` to GitHub Code Scanning. |
| `fail-on-block` | No | `true` | Fail the check when `critical`/`high` findings block merge. |

## Outputs

| Output | Description |
|---|---|
| `approved` | `true` if all read-only auditors passed, `false` otherwise. |
| `markdown-file` | Path to `hilvanor-pr.md`. |
| `sarif-file` | Path to `hilvanor.sarif` (SARIF 2.1.0). |

## Privacy & Zero Retention

- **BYOK (`llm-api-key`):** encrypted over HTTPS, used strictly in-memory for the single request, and **never stored or logged**.
- **Source code diffs:** processed statelessly in-memory and **never persisted** or used to train models.

## Links

- **Hilvanor MCP (VS Code, Cursor, Claude, Antigravity):** [hilvanor.qualityvanguard.dev](https://hilvanor.qualityvanguard.dev/)
- **Quality Vanguard (QA Automation & Engineering):** [qualityvanguard.dev](https://qualityvanguard.dev/)
- **Support:** `soporte@qualityvanguard.dev`
