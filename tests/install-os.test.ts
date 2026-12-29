import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectVisitorOs,
  formatInstallOs,
  pickInstallIndexForOs,
} from '../src/lib/install-os.ts';
import type { InstallOs } from '../src/lib/types.ts';

test('formatInstallOs uses stable Linux/Windows/macOS labels', () => {
  const all: InstallOs[] = ['linux', 'windows', 'macos'];
  assert.equal(formatInstallOs(all), 'Linux · Windows · macOS');
  assert.equal(formatInstallOs(['linux']), 'Linux');
  assert.equal(formatInstallOs(['macos', 'windows']), 'Windows · macOS');
});

test('detectVisitorOs reads modern and legacy navigator fields', () => {
  assert.equal(detectVisitorOs({ userAgentData: { platform: 'Windows' } }), 'windows');
  assert.equal(detectVisitorOs({ platform: 'MacIntel' }), 'macos');
  assert.equal(detectVisitorOs({ platform: 'Linux x86_64' }), 'linux');
  assert.equal(detectVisitorOs({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' }), 'linux');
  assert.equal(detectVisitorOs({}), null);
});

test('pickInstallIndexForOs preselects the first matching tab and falls back to primary', () => {
  const installs: { os: InstallOs[] }[] = [
    { os: ['linux'] },
    { os: ['windows'] },
    { os: ['linux', 'macos'] },
  ];

  assert.equal(pickInstallIndexForOs(installs, 'windows'), 1);
  assert.equal(pickInstallIndexForOs(installs, 'macos'), 2);
  assert.equal(pickInstallIndexForOs(installs, 'linux'), 0);
  assert.equal(pickInstallIndexForOs(installs, null), 0);
  assert.equal(pickInstallIndexForOs([], 'linux'), 0);
});
