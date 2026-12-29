# sudo98 Roadmap

The canonical roadmap lives in `src/data/roadmap.yml` and is rendered on `/roadmap`.
This file is a short human-readable summary; keep it in sync with the YAML file.
Collections, pinned tags, recents and `/tags` are already live; the remaining
Sidebar v2 item is the update markers on pinned tags.

| Status | Item | Help wanted |
|---|---|---|
| Done | Initial content, taxonomy and data contract | — |
| Doing | Phase 1 web catalog (RTL workspace, search, facets, project pages) | Yes |
| Doing | Optional GitHub stats sync into `src/data/stats.json` | No |
| Doing | Adding more verified Iranian projects | Yes |
| Next | Sidebar v2: curated collections, pinnable tags with update dots, recents, `/tags` | Yes |
| Next | Comments, voting and the Rust (Axum) API behind `src/lib/data-provider.ts` | No |

Status values are `done`, `doing` and `next`. Items can set `help_wanted: true`
and link to a GitHub issue with `issue: https://...`.

See `CONTRIBUTING.md` to submit a project or pick up a roadmap item.
