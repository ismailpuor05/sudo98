import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function src(path: string): string {
  return readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
}

test('all badges are icon-only and open one shared popover', () => {
  const badges = src('components/ProjectBadges.tsx');
  const popover = src('components/ProjectBadgePopover.tsx');

  assert.ok(badges.includes('h-6 w-6 shrink-0 items-center justify-center'));
  assert.ok(badges.includes('<ProjectBadgeIcon id={badge.id} size={14} />'));
  assert.ok(!badges.includes('badge.label}</span>'));
  assert.ok(!badges.includes('isOs'));
  assert.ok(badges.includes('aria-label={badge.label}'));
  assert.ok(badges.includes('aria-haspopup="dialog"'));
  assert.ok(badges.includes('onPointerEnter'));
  assert.ok(badges.includes("event.pointerType !== 'mouse'"));
  assert.ok(badges.includes('onPointerLeave'));
  assert.ok(badges.includes('onFocus'));
  assert.ok(badges.includes('onClick'));
  assert.ok(badges.includes('activeBadgeCloser'));
  assert.ok(badges.includes('<ProjectBadgePopover'));

  assert.ok(popover.includes("import { createPortal } from 'preact/compat'"));
  assert.ok(popover.includes('createPortal(panel, document.body)'));
  assert.ok(popover.includes('fixed z-[60]'));
  assert.ok(popover.includes('getBoundingClientRect'));
  assert.ok(popover.includes('window.innerWidth'));
  assert.ok(popover.includes('window.innerHeight'));
  assert.ok(popover.includes('clamp('));
  assert.ok(popover.includes('role="dialog"'));
  assert.ok(popover.includes('{badge.label}'));
  assert.ok(popover.includes('{description}'));
  assert.ok(popover.includes('دیدن همه'));
  assert.ok(popover.includes("event.code !== 'Escape'"));
  assert.ok(popover.includes("document.addEventListener('pointerdown'"));
  assert.ok(popover.includes('onPointerEnter'));
  assert.ok(popover.includes('onPointerLeave'));
});

test('badge explanations live with the badge mappings in one file', () => {
  const badges = src('lib/project-badges.ts');
  const descriptions = [...badges.matchAll(/description: '([^']+)'/g)].map((match) => match[1]);

  assert.equal(descriptions.length, 11);
  for (const description of descriptions) {
    assert.ok(description.trim().length > 0);
    assert.ok(/[\u0600-\u06FF]/.test(description));
  }
});
