import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectManager,
  detectPastedInput,
  detectScriptUrl,
  detectStoreLink,
} from '../src/lib/command-detect.ts';

test('detects common package-manager install commands', () => {
  const cases: [string, string][] = [
    ['npm install my-app', 'npm'],
    ['npm i my-app', 'npm'],
    ['npm install -g my-app', 'npm'],
    ['yarn add my-app', 'yarn'],
    ['yarn global add my-app', 'yarn'],
    ['pip install my-app', 'pip'],
    ['pip3 install my-app', 'pip'],
    ['python -m pip install my-app', 'pip'],
    ['python3 -m pip install my-app', 'pip'],
    ['uv pip install my-app', 'uv'],
    ['uv tool install my-app', 'uv'],
    ['uv add my-app', 'uv'],
    ['pacman -S my-app', 'pacman'],
    ['sudo pacman -Syu my-app', 'pacman'],
    ['yay -S my-app', 'aur'],
    ['paru -S my-app', 'aur'],
    ['dnf install my-app', 'dnf'],
    ['sudo dnf install my-app', 'dnf'],
    ['apt install my-app', 'apt'],
    ['sudo apt-get install -y my-app', 'apt'],
    ['winget install my-app', 'winget'],
    ['brew install my-app', 'brew'],
    ['cargo install my-app', 'cargo'],
    ['go install example.com/my-app@latest', 'go'],
    ['nuget install my-app', 'nuget'],
    ['$ npm install my-app', 'npm'],
    ['FOO=bar sudo -E apt-get install -y my-app', 'apt'],
    ['/usr/bin/npm install my-app', 'npm'],
    ['npm.cmd install my-app', 'npm'],
  ];

  for (const [command, manager] of cases) {
    assert.equal(detectManager(command), manager, command);
  }
});

test('detects remote install-script commands and extracts their script URL', () => {
  const commands = [
    'curl -fsSL https://example.com/install.sh | sh',
    'curl -fsSL https://example.com/install.sh | bash',
    'wget -qO- https://example.com/install.sh | sh',
    'bash <(curl -fsSL https://example.com/install.sh)',
    'sh -c "$(curl -fsSL https://example.com/install.sh)"',
  ];

  for (const command of commands) {
    assert.equal(detectManager(command), 'script', command);
  }
  assert.equal(detectScriptUrl(commands[0]), 'https://example.com/install.sh');
  assert.equal(detectScriptUrl('curl https://example.com/install.sh'), 'https://example.com/install.sh');
  assert.equal(detectScriptUrl('npm install my-app'), null);
  assert.equal(detectScriptUrl('curl ftp://example.com/install.sh | sh'), null);
});

test('ambiguous or non-install commands return null instead of guessing', () => {
  for (const command of [
    '',
    '   ',
    'npm run build',
    'npm --version',
    'yarn test',
    'pip list',
    'uv run my-app',
    'cargo build',
    'go test ./...',
    'brew update',
    'curl https://example.com/install.sh',
    'echo hello',
    'https://example.com',
    'https://example.com/install.sh | sh',
    'pnpm install my-app',
  ]) {
    assert.equal(detectManager(command), null, command);
  }
});

test('detects valid official store URLs and rejects other URLs', () => {
  assert.equal(
    detectStoreLink('https://play.google.com/store/apps/details?id=com.example.app'),
    'google_play',
  );
  assert.equal(
    detectStoreLink('https://f-droid.org/packages/com.example.app/'),
    'fdroid',
  );
  assert.equal(
    detectStoreLink('https://flathub.org/apps/com.example.App'),
    'flathub',
  );
  assert.equal(
    detectStoreLink('https://apps.microsoft.com/detail/9NBLGGH4R315'),
    'microsoft_store',
  );
  assert.equal(
    detectStoreLink('https://addons.mozilla.org/firefox/addon/ublock-origin/'),
    'firefox_addon',
  );
  assert.equal(
    detectStoreLink(
      'https://chromewebstore.google.com/detail/ublock-origin/cjpalhdlnbpafiamejdnhcphjbkeiagm',
    ),
    'chrome_extension',
  );
  assert.equal(
    detectStoreLink('https://cafebazaar.ir/app/com.example.app'),
    'cafebazaar',
  );
  assert.equal(detectStoreLink('https://myket.ir/app/com.example.app'), 'myket');

  assert.equal(detectStoreLink('https://example.com'), null);
  assert.equal(
    detectStoreLink('http://play.google.com/store/apps/details?id=com.example.app'),
    null,
  );
  assert.equal(detectPastedInput('https://example.com').kind, 'unknown');
});

test('detectPastedInput classifies empty, install, store and unknown input', () => {
  assert.deepEqual(detectPastedInput('   '), { kind: 'empty' });
  assert.deepEqual(detectPastedInput('npm install my-app'), {
    kind: 'install',
    manager: 'npm',
  });
  assert.deepEqual(
    detectPastedInput('https://flathub.org/apps/com.example.App'),
    { kind: 'store', linkType: 'flathub' },
  );
  assert.deepEqual(detectPastedInput('echo hello'), { kind: 'unknown' });
});
