import test from 'node:test';
import assert from 'node:assert/strict';
import { groupInstallTabs } from '../src/lib/install-tabs.ts';
import type { Install } from '../src/lib/types.ts';

test('groupInstallTabs merges only commands sharing an explicit tab key', () => {
  const installs: Install[] = [
    { manager: 'npm', command: 'npm install demo', primary: true, os: ['linux', 'windows', 'macos'] },
    {
      manager: 'dnf',
      command: 'dnf install demo-vf-fonts',
      primary: false,
      os: ['linux'],
      tab: 'dnf',
      label: 'Main variable font package',
    },
    {
      manager: 'dnf',
      command: 'dnf install demo-fonts-all',
      primary: false,
      os: ['linux'],
      tab: 'dnf',
      label: 'All variants',
    },
    {
      manager: 'script',
      command: 'curl linux | bash',
      primary: false,
      os: ['linux'],
      label: 'کلاینت',
    },
    {
      manager: 'script',
      command: 'irm windows | iex',
      primary: false,
      os: ['windows'],
      label: 'کلاینت ویندوز',
    },
  ];

  const tabs = groupInstallTabs(installs, {
    npm: 'npm',
    dnf: 'dnf',
    script: 'اسکریپت نصب',
  });

  assert.deepEqual(
    tabs.map((tab) => tab.label),
    ['npm', 'dnf', 'اسکریپت نصب Linux', 'اسکریپت نصب Windows'],
  );
  assert.equal(tabs.filter((tab) => tab.label === 'dnf').length, 1);
  assert.equal(tabs[1].key, 'tab:dnf');
  assert.equal(tabs[1].manager, 'dnf');
  assert.deepEqual(
    tabs[1].installs.map((install) => install.command),
    ['dnf install demo-vf-fonts', 'dnf install demo-fonts-all'],
  );
  assert.deepEqual(tabs[1].installs.map((install) => install.label), [
    'Main variable font package',
    'All variants',
  ]);
  assert.deepEqual(tabs[1].os, ['linux']);
  assert.deepEqual(
    tabs.slice(2).flatMap((tab) => tab.installs.map((install) => install.command)),
    ['curl linux | bash', 'irm windows | iex'],
  );
});

test('groupInstallTabs keeps method labels and OS suffix rules', () => {
  const installs: Install[] = [
    { manager: 'script', command: 'one', primary: true, os: ['linux'] },
    { manager: 'script', command: 'two', primary: false, os: ['windows'] },
    { manager: 'npm', command: 'npm i demo', primary: false, os: ['linux', 'macos', 'windows'] },
  ];
  const tabs = groupInstallTabs(installs, {
    script: 'اسکریپت نصب',
    npm: 'npm',
  });

  assert.equal(tabs.length, 3);
  assert.deepEqual(
    tabs.map((tab) => tab.label),
    ['اسکریپت نصب Linux', 'اسکریپت نصب Windows', 'npm'],
  );
  assert.deepEqual(
    tabs.map((tab) => tab.installs[0].command),
    ['one', 'two', 'npm i demo'],
  );
  // A unique method keeps its method-only label even when it supports several OSes.
  assert.deepEqual(tabs[2].os, ['windows', 'macos', 'linux']);
});

test('groupInstallTabs falls back to raw manager ids and keeps duplicates separate', () => {
  const installs: Install[] = [
    { manager: 'custom', command: 'custom one', primary: true, os: ['linux'] },
    { manager: 'custom', command: 'custom two', primary: false, os: ['macos'] },
  ];
  const tabs = groupInstallTabs(installs, {});

  assert.deepEqual(
    tabs.map((tab) => tab.label),
    ['custom Linux', 'custom macOS'],
  );
  assert.equal(tabs.length, 2);
});
