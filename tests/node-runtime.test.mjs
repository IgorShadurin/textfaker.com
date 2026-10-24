import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import checker from '../scripts/check-node-version.cjs';
const { supported } = checker;
test('rejects vulnerable, unsupported and prerelease runtimes', () => {
  for (const v of ['24.10.0', '24.22.0', '22.23.3', '20.20.2', '25.0.0', '24.22.1-rc.1', 'invalid']) assert.equal(supported(v), false);
  for (const v of ['24.22.1', '24.22.2', '24.23.0']) assert.equal(supported(v), true);
});
test('Docker, nvm and package metadata enforce the same baseline', () => {
  assert.equal(readFileSync('.nvmrc', 'utf8').trim(), '24.22.1');
  assert.match(readFileSync('Dockerfile', 'utf8'), /^FROM node:24\.22\.1-bookworm-slim/m);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  assert.equal(pkg.engines.node, '>=24.22.1 <25');
  assert.deepEqual(lock.packages[''].engines, pkg.engines);
});
