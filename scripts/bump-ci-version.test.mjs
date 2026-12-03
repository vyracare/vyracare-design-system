import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./bump-ci-version.mjs', import.meta.url));
function run(message) {
  const dir = mkdtempSync(join(tmpdir(), 'version-test-'));
  try {
    mkdirSync(join(dir, 'libs', 'vyracare-ui'), { recursive: true });
    writeFileSync(join(dir, 'package.json'), '{"version":"2.0.1"}');
    writeFileSync(join(dir, 'libs', 'vyracare-ui', 'package.json'), '{"version":"2.0.1"}');
    writeFileSync(join(dir, 'package-lock.json'), '{"version":"2.0.1","packages":{"":{"version":"2.0.1"}}}');
    execFileSync(process.execPath, [script], { cwd: dir, env: { ...process.env, BASE_VERSION: '2.0.1', COMMIT_MESSAGE: message }, stdio: 'pipe' });
    return JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
test('usa tipo convencional presente no corpo do merge', () => {
  assert.equal(run('Merge pull request #2 from feature\n\nfeat: adiciona seletor'), '2.1.0');
  assert.equal(run('Merge pull request #3 from fix\n\nfix: corrige versionamento'), '2.0.2');
});
test('mantem suporte a commits convencionais e rejeita mensagens desconhecidas', () => {
  assert.equal(run('fix: ajusta campo'), '2.0.2');
  assert.throws(() => run('mensagem sem tipo'));
});
