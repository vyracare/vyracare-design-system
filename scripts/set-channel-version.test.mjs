import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./set-channel-version.mjs', import.meta.url));
function run(channel, number = '42', attempt = '2') {
  const dir = mkdtempSync(join(tmpdir(), 'channel-version-test-'));
  try {
    mkdirSync(join(dir, 'libs', 'vyracare-ui'), { recursive: true });
    writeFileSync(join(dir, 'package.json'), '{"version":"2.2.0"}');
    writeFileSync(join(dir, 'libs', 'vyracare-ui', 'package.json'), '{"version":"2.2.0"}');
    writeFileSync(join(dir, 'package-lock.json'), '{"version":"2.2.0","packages":{"":{"version":"2.2.0"}}}');
    const output = execFileSync(process.execPath, [script], {
      cwd: dir,
      env: { ...process.env, RELEASE_CHANNEL: channel, GITHUB_RUN_NUMBER: number, GITHUB_RUN_ATTEMPT: attempt },
      encoding: 'utf8',
      stdio: 'pipe',
    }).trim();
    return {
      output,
      root: JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version,
      lib: JSON.parse(readFileSync(join(dir, 'libs', 'vyracare-ui', 'package.json'), 'utf8')).version,
      lockRoot: JSON.parse(readFileSync(join(dir, 'package-lock.json'), 'utf8')).packages[''].version,
    };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('gera versões imutáveis separadas para dev e hml', () => {
  for (const channel of ['dev', 'hml']) {
    const result = run(channel);
    assert.equal(result.output, `2.2.0-${channel}.42.2`);
    assert.equal(result.root, result.output);
    assert.equal(result.lib, result.output);
    assert.equal(result.lockRoot, result.output);
  }
});

test('rejeita canal ou versão base inválidos', () => {
  assert.throws(() => run('prod'));
  const dir = mkdtempSync(join(tmpdir(), 'channel-version-invalid-test-'));
  try {
    mkdirSync(join(dir, 'libs', 'vyracare-ui'), { recursive: true });
    writeFileSync(join(dir, 'package.json'), '{"version":"2.2.0-dev.1.1"}');
    writeFileSync(join(dir, 'libs', 'vyracare-ui', 'package.json'), '{"version":"2.2.0"}');
    writeFileSync(join(dir, 'package-lock.json'), '{"version":"2.2.0","packages":{"":{"version":"2.2.0"}}}');
    assert.throws(() => execFileSync(process.execPath, [script], {
      cwd: dir,
      env: { ...process.env, RELEASE_CHANNEL: 'hml', GITHUB_RUN_NUMBER: '2', GITHUB_RUN_ATTEMPT: '1' },
      stdio: 'pipe',
    }));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
