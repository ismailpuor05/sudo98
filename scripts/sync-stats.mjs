#!/usr/bin/env node
// Fetch real GitHub metadata for every project into src/data/stats.json.
// This script NEVER edits src/content/projects/*.yml.
// Token is optional: set GITHUB_TOKEN or GH_TOKEN to raise API rate limits.
// When a GitHub request fails, the project's previous stats entry is kept.

import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { load } from 'js-yaml';

const root = process.cwd();
const projectsDir = path.join(root, 'src/content/projects');
const statsFile = path.join(root, 'src/data/stats.json');

const token = (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '').trim();
const headers = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'sudo98-stats-sync',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

async function fetchJson(url) {
  try {
    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return { ok: false, status: response.status, data: null };
    }

    return { ok: true, status: response.status, data: await response.json() };
  } catch (error) {
    return { ok: false, status: 0, data: null, error: String(error) };
  }
}

function parseRepoSlug(repoUrl) {
  try {
    const parts = new URL(repoUrl).pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    return `${parts[0]}/${parts[1].replace(/\.git$/, '')}`;
  } catch {
    return null;
  }
}

async function readProjects() {
  const files = (await readdir(projectsDir)).filter((name) => name.endsWith('.yml')).sort();
  const projects = [];

  for (const file of files) {
    const raw = await readFile(path.join(projectsDir, file), 'utf8');
    const data = load(raw);
    const slug = file.replace(/\.yml$/, '');
    const repoSlug = data?.repo ? parseRepoSlug(data.repo) : null;

    if (repoSlug) projects.push({ slug, repoSlug });
    else console.warn(`! ${slug}: no valid GitHub repo URL, skipping`);
  }

  return projects;
}

async function readPreviousProjects() {
  try {
    const parsed = JSON.parse(await readFile(statsFile, 'utf8'));
    const projects = parsed?.projects;
    if (projects && typeof projects === 'object' && !Array.isArray(projects)) {
      return projects;
    }
  } catch {
    /* missing or unreadable stats file: start without previous values */
  }
  return {};
}

async function main() {
  const projects = await readProjects();
  const previous = await readPreviousProjects();
  const fetchedAt = new Date().toISOString();
  const entries = {};
  const failures = [];
  let fetched = 0;
  let preserved = 0;

  for (const { slug, repoSlug } of projects) {
    const previousEntry = previous[slug];
    const repo = await fetchJson(`https://api.github.com/repos/${repoSlug}`);

    if (!repo.ok || !repo.data) {
      failures.push(`${slug} (${repoSlug}): repo request failed (status ${repo.status})`);
      if (previousEntry && typeof previousEntry === 'object') {
        entries[slug] = previousEntry;
        preserved += 1;
      }
      continue;
    }

    // Latest release is optional metadata; a missing release (404) is not an
    // error. On other failures retain the previous release fields if present.
    const release = await fetchJson(`https://api.github.com/repos/${repoSlug}/releases/latest`);
    const releaseFailed = !release.ok && release.status !== 404;
    const hasRelease = release.ok && release.data && typeof release.data.tag_name === 'string';
    const keepPreviousRelease =
      releaseFailed && previousEntry && typeof previousEntry === 'object' ? previousEntry : null;

    entries[slug] = {
      repo: repoSlug,
      stars: typeof repo.data.stargazers_count === 'number' ? repo.data.stargazers_count : null,
      language: typeof repo.data.language === 'string' ? repo.data.language : null,
      latest_version: hasRelease
        ? release.data.tag_name
        : (keepPreviousRelease?.latest_version ?? null),
      released_at: hasRelease
        ? (release.data.published_at ?? release.data.created_at ?? null)
        : (keepPreviousRelease?.released_at ?? null),
      pushed_at: repo.data.pushed_at ?? null,
      archived: typeof repo.data.archived === 'boolean' ? repo.data.archived : null,
      fetched_at: fetchedAt,
    };
    fetched += 1;

    console.log(
      `✓ ${slug}: ${entries[slug].stars ?? '?'} stars, ${
        entries[slug].latest_version ?? 'no release'
      }`,
    );
  }

  if (fetched === 0) {
    console.warn('\n⚠️  GitHub/network unavailable; src/data/stats.json left unchanged.');
    if (preserved > 0) {
      console.warn(`   Kept previous stats for ${preserved} project(s).`);
    }
    for (const failure of failures) console.warn(`   - ${failure}`);
    return;
  }

  await writeFile(
    statsFile,
    `${JSON.stringify({ generated_at: fetchedAt, projects: entries }, null, 2)}\n`,
    'utf8',
  );

  console.log(
    `\nSaved stats for ${fetched}/${projects.length} projects to src/data/stats.json` +
      (preserved > 0 ? ` (kept previous stats for ${preserved})` : ''),
  );
  if (failures.length > 0) {
    console.warn('Preserved/skipped after failed requests:');
    for (const failure of failures) console.warn(`   - ${failure}`);
  }
}

main().catch((error) => {
  console.warn(`⚠️  Stats sync failed; src/data/stats.json left unchanged.\n${error}`);
});
