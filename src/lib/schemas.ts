import { z } from 'zod';
import {
  interfaceValues,
  iranLinkValues,
  persianSupportValues,
  platformValues,
  roadmapStatusValues,
  worksInIranValues,
  type FacetMatch,
  type TaxonomyNode,
} from './types';

// ── Projects ────────────────────────────────────────────────────────────────

export const installSchema = z.object({
  manager: z.string().min(1),
  command: z.string().min(1),
  primary: z.boolean().default(false),
});

export const projectSchema = z
  .object({
    name: z.string().min(1),
    summary: z.string().min(1),
    description: z.string().min(1).optional(),
    repo: z.url(),
    homepage: z.url().optional(),
    license: z.string().min(1),
    platforms: z.array(z.enum(platformValues)).min(1),
    interfaces: z.array(z.enum(interfaceValues)).default([]),
    installs: z.array(installSchema).default([]),
    topics: z.array(z.string().min(1)).min(1),
    alternative_to: z.array(z.string().min(1)).default([]),
    persian_support: z.enum(persianSupportValues),
    works_in_iran: z.enum(worksInIranValues),
    iran_link: z.enum(iranLinkValues),
    needs_support: z.boolean().default(false),
    support_note: z.string().min(1).optional(),
    support_url: z.url().optional(),
  })
  .superRefine((project, ctx) => {
    const primaries = project.installs.filter((install) => install.primary);
    if (primaries.length > 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['installs'],
        message: 'Only one install command may be marked primary.',
      });
    }

    if (project.needs_support && !project.support_note) {
      ctx.addIssue({
        code: 'custom',
        path: ['support_note'],
        message: 'support_note is required when needs_support is true.',
      });
    }
  });

// ── Taxonomy ────────────────────────────────────────────────────────────────

const facetMatchSchema: z.ZodType<FacetMatch> = z.object({
  platforms: z.array(z.enum(platformValues)).optional(),
  interfaces: z.array(z.enum(interfaceValues)).optional(),
  package_managers: z.array(z.string().min(1)).optional(),
  topics: z.array(z.string().min(1)).optional(),
  alternative_to: z.array(z.string().min(1)).optional(),
  persian_support: z.array(z.enum(persianSupportValues)).optional(),
  works_in_iran: z.array(z.enum(worksInIranValues)).optional(),
  iran_link: z.array(z.enum(iranLinkValues)).optional(),
});

const taxonomyNodeSchema: z.ZodType<TaxonomyNode> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    label: z.string().min(1),
    match: facetMatchSchema,
    children: z.array(taxonomyNodeSchema).optional(),
  }),
);

export const taxonomyGroupSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
    param: z.string().min(1),
    kind: z.enum(['tree', 'dynamic']).default('tree'),
    source: z.enum(['topics', 'alternative_to']).optional(),
    labels: z.record(z.string(), z.string()).default({}),
    nodes: z.array(taxonomyNodeSchema).default([]),
  })
  .superRefine((group, ctx) => {
    if (group.kind === 'dynamic' && !group.source) {
      ctx.addIssue({
        code: 'custom',
        path: ['source'],
        message: 'Dynamic taxonomy groups need a source.',
      });
    }
  });

export const taxonomyFileSchema = z.object({
  groups: z.array(taxonomyGroupSchema).min(1),
});

// ── Sponsors ────────────────────────────────────────────────────────────────

export const sponsorFileSchema = z.object({
  sponsors: z
    .array(
      z.object({
        name: z.string().min(1),
        url: z.url(),
        note: z.string().min(1).optional(),
      }),
    )
    .default([]),
});

// ── Roadmap ─────────────────────────────────────────────────────────────────

export const roadmapFileSchema = z.object({
  items: z
    .array(
      z.object({
        title: z.string().min(1),
        status: z.enum(roadmapStatusValues),
        description: z.string().min(1).optional(),
        help_wanted: z.boolean().default(false),
        issue: z.url().optional(),
      }),
    )
    .default([]),
});

// ── Stats (written only by the sync script) ─────────────────────────────────

export const statsEntrySchema = z.object({
  repo: z.string().min(1),
  stars: z.number().int().nonnegative().nullable(),
  latest_version: z.string().nullable(),
  released_at: z.string().nullable(),
  pushed_at: z.string().nullable(),
  archived: z.boolean().nullable(),
  fetched_at: z.string(),
});

export const statsFileSchema = z.object({
  generated_at: z.string().nullable(),
  projects: z.record(z.string(), statsEntrySchema),
});
