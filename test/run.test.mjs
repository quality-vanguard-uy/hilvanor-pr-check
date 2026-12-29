import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runAudit } from '../src/run.mjs';

function startMockServer(handler) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => handler(req, res, JSON.parse(body || '{}')));
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/mcp` });
    });
  });
}

test('approves PR and writes markdown + SARIF + GITHUB_OUTPUT', async () => {
  const { server, url } = await startMockServer((req, res, payload) => {
    assert.equal(req.headers['x-qv-license-key'], 'qv_test_key');
    assert.equal(payload.params.name, 'hv_pr_check');
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      result: {
        structuredContent: {
          resultado: {
            aprobado: true,
            markdown: '### Hilvanor Verdict: APPROVED',
            sarif: { version: '2.1.0', runs: [] },
          },
        },
      },
    }));
  });

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hv-action-'));
  const ghOut = path.join(tmp, 'gh_out.txt');
  process.exitCode = 0;

  try {
    const res = await runAudit({
      QV_LICENSE_KEY: 'qv_test_key',
      LLM_API_KEY: 'mock_llm_key',
      LLM_PROVIDER: 'gemini',
      HV_LANG: 'en',
      MCP_URL: url,
      WORK_DIR: tmp,
      GITHUB_OUTPUT: ghOut,
      MOCK_DIFF: 'diff --git a/a.ts b/a.ts\n+export const ok = true;\n',
      MOCK_FILES: 'a.ts',
    });

    assert.equal(res.approved, true);
    assert.equal(res.sarifWritten, true);
    assert.match(fs.readFileSync(path.join(tmp, 'hilvanor-pr.md'), 'utf8'), /<!-- hilvanor-pr-check -->/);
    assert.ok(fs.existsSync(path.join(tmp, 'hilvanor.sarif')));
    assert.match(fs.readFileSync(ghOut, 'utf8'), /approved=true/);
    assert.equal(process.exitCode, 0);
  } finally {
    server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('blocks PR and sets exitCode=1 when critical findings exist', async () => {
  const { server, url } = await startMockServer((_req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      result: {
        structuredContent: {
          resultado: {
            aprobado: false,
            markdown: '<!-- hilvanor-pr-check -->\n### BLOCKED: secret leaked',
            sarif: { version: '2.1.0', runs: [] },
          },
        },
      },
    }));
  });

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hv-action-'));
  process.exitCode = 0;

  try {
    const res = await runAudit({
      QV_LICENSE_KEY: 'qv_test_key',
      LLM_API_KEY: 'mock_llm_key',
      MCP_URL: url,
      WORK_DIR: tmp,
      FAIL_ON_BLOCK: 'true',
      MOCK_DIFF: 'diff --git a/a.ts b/a.ts\n+const k = "leak";\n',
      MOCK_FILES: 'a.ts',
    });

    assert.equal(res.approved, false);
    assert.equal(process.exitCode, 1);
  } finally {
    process.exitCode = 0;
    server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('fails cleanly when qv-license-key is missing', async () => {
  await assert.rejects(
    () => runAudit({ LLM_API_KEY: 'mock_llm_key' }),
    /Missing required input: qv-license-key/,
  );
});
