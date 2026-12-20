import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./bump-ci-version.mjs', import.meta.url));
function run(message, baseVersion = '2.0.1') {
  const dir = mkdtempSync(join(tmpdir(), 'version-test-'));
  try {
    mkdirSync(join(dir, 'libs', 'vyracare-ui'), { recursive: true });
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: baseVersion }));
    writeFileSync(join(dir, 'libs', 'vyracare-ui', 'package.json'), JSON.stringify({ version: baseVersion }));
    writeFileSync(join(dir, 'package-lock.json'), JSON.stringify({ version: baseVersion, packages: { '': { version: baseVersion } } }));
    execFileSync(process.execPath, [script], { cwd: dir, env: { ...process.env, BASE_VERSION: baseVersion, COMMIT_MESSAGE: message }, stdio: 'pipe' });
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
test('remove o sufixo de canal ao calcular a próxima versão estável', () => {
  assert.equal(run('fix: promove versão validada em hml', '2.2.0-hml.8.1'), '2.2.1');
  assert.equal(run('feat: publica componente validado em hml', '2.2.0-hml.8.1'), '2.3.0');
});
