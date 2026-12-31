import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function src(path: string): string {
  return readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
}

test('cards and list rows put the developer beside the project title and link it', () => {
  const card = src('components/explorer/ProjectCard.tsx');
  const row = src('components/explorer/ProjectListRow.tsx');
  const developer = src('components/ProjectDeveloper.tsx');

  for (const component of [card, row]) {
    assert.ok(component.includes("resolveTagHref(taxonomy, 'developer', developer)"));
    assert.ok(
      component.includes('<ProjectDeveloper developer={developer} href={developerHref}'),
    );
    assert.ok(component.includes('·'));
    assert.equal(component.match(/<ProjectDeveloper/g)?.length, 1);
    assert.ok(component.indexOf('<ProjectDeveloper') < component.indexOf('<ProjectBadges'));
    assert.ok(component.includes('categoryLabel,'));
    assert.ok(component.includes('languageLabel: language,'));
    assert.ok(component.includes('visibleProjectLanguage(rawLanguage, project, categoryLabel)'));
    assert.ok(component.includes('categoryCoveredByBadges(project.category, badges)'));
    assert.ok(component.includes('flex-wrap'));
  }

  assert.ok(developer.includes('relative z-10'));
  assert.ok(developer.includes('truncate'));
  assert.ok(developer.includes('font-mono text-xs text-fg-muted'));
  assert.ok(developer.includes('hover:text-fg hover:underline'));
  assert.ok(!developer.includes('<User'));
});

test('cards drop license, Persian-support and install chips and keep the footer icons only', () => {
  const card = src('components/explorer/ProjectCard.tsx');
  const footer = card.indexOf('border-t border-border pt-2.5');

  assert.ok(footer >= 0);
  assert.ok(card.indexOf('<ProjectDeveloper') < footer);
  assert.ok(!card.includes('پشتیبانی فارسی'));
  assert.ok(!card.includes("resolveTagHref(taxonomy, 'license'"));
  assert.ok(!card.includes('package_managers'));
  assert.ok(!card.includes('installMethods'));
  assert.ok(!card.includes('persianSupportLabels'));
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
  assert.ok(row.includes('<div class="flex min-w-0 flex-1 flex-col gap-0.5">'));
  assert.ok(row.includes('line-clamp-2 min-w-0 break-words text-start text-xs text-fg-muted'));
  assert.ok(row.includes('dir="ltr"'));
  assert.ok(row.includes('<bdi dir="auto">{project.summary}</bdi>'));
  assert.ok(!row.includes("{' - '}"));
  assert.ok(!row.includes('<ProjectBadges badges={badges} />'));
  assert.ok(badges.includes('inline?: boolean'));
  assert.ok(badges.includes('class="contents"'));
});
