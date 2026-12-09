import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const statuslineScript = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  'statusline.ts'
);

function runStatusline(input: unknown): string {
  const result = spawnSync('node', [statuslineScript], {
    input: JSON.stringify(input),
    encoding: 'utf-8',
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.replace(/\x1b\[[0-9;]*m/g, '');
}

const cases: [string, string][] = [
  ['low', '○'],
  ['medium', '◑'],
  ['high', '●'],
  ['xhigh', '◉'],
  ['max', '◈'],
];

for (const [level, icon] of cases) {
  test(`statusline: shows ${icon} for effort ${level}`, () => {
    const out = runStatusline({ model: { display_name: 'Opus 5.5' }, effort: { level } });
    assert.ok(out.startsWith(`${icon} Opus 5.5`), out);
  });
}

test('statusline: omits effort icon when effort is absent', () => {
  const out = runStatusline({ model: { display_name: 'Haiku 5.5' } });
  assert.equal(out, 'Haiku 5.5');
});

test('statusline: omits effort icon for unknown level', () => {
  const out = runStatusline({ model: { display_name: 'Opus 5.5' }, effort: { level: 'turbo' } });
  assert.equal(out, 'Opus 5.5');
});
