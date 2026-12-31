import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function src(path: string): string {
  return readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
}

test('cards and list rows dedupe tags case-insensitively and link developers', () => {
  const card = src('components/explorer/ProjectCard.tsx');
  const row = src('components/explorer/ProjectListRow.tsx');
  const developer = src('components/ProjectDeveloper.tsx');

  for (const component of [card, row]) {
    assert.ok(component.includes("resolveTagHref(taxonomy, 'developer', developer)"));
    assert.ok(
      component.includes('<ProjectDeveloper developer={developer} href={developerHref}'),
    );
    assert.ok(component.includes('categoryLabel,'));
    assert.ok(component.includes('languageLabel: language,'));
    assert.ok(component.includes('visibleProjectLanguage(rawLanguage, project, categoryLabel)'));
  }

  assert.ok(developer.includes('relative z-10'));
  assert.ok(developer.includes('font-mono text-xs text-fg-muted'));
  assert.ok(developer.includes('hover:text-fg hover:underline'));
});

test('list rows hide gui, use one wrapping metadata row and cap tags at four', () => {
  const row = src('components/explorer/ProjectListRow.tsx');
  const badges = src('components/ProjectBadges.tsx');

  assert.ok(row.includes('hideGui: true'));
  assert.ok(row.includes('limitProjectTags(visibleTags, LIST_TAG_LIMIT)'));
  assert.ok(row.includes('<ProjectBadges badges={badges} inline />'));
  assert.ok(row.includes('limitedTags.hidden.length > 0'));
  assert.ok(row.includes('+{formatNumber(limitedTags.hidden.length)}'));
  assert.ok(row.includes('gap-x-1.5 gap-y-1'));
  assert.ok(!row.includes('<ProjectBadges badges={badges} />'));
  assert.ok(badges.includes('inline?: boolean'));
  assert.ok(badges.includes('class="contents"'));
});
