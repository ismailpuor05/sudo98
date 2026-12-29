import { z } from 'zod';
import { isStoreLinkType, isTelegramUrl, isValidStoreUrl } from './project-links.ts';
import {
  categoryValues,
  installOsValues,
  interfaceValues,
  iranLinkValues,
  linkTypeValues,
  persianSupportValues,
  platformValues,
  roadmapStatusValues,
  worksInIranValues,
  type FacetMatch,
  type TaxonomyNode,
} from './types.ts';
import { normalizeTag, TAG_PATTERN } from './tags.ts';
import { parseVideoUrl, videoKey } from './videos.ts';

// ── Projects ────────────────────────────────────────────────────────────────

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

const httpUrlSchema = z
  .url()
  .refine(isHttpUrl, { message: 'URL must use http or https.' });

const projectLinkSchema = z
  .object({
    type: z.enum(linkTypeValues),
    url: httpUrlSchema,
  })
  .superRefine((link, ctx) => {
    if (link.type === 'telegram' && !isTelegramUrl(link.url)) {
      ctx.addIssue({
        code: 'custom',
        path: ['url'],
        message: 'Telegram links must be https://t.me/... URLs.',
      });
    }

    if (isStoreLinkType(link.type) && !isValidStoreUrl(link.type, link.url)) {
      ctx.addIssue({
        code: 'custom',
        path: ['url'],
        message: `${link.type} links must use https on the official store domain.`,
      });
    }
  });

export const videoUrlSchema = z
  .string()
  .trim()
  .refine((value) => parseVideoUrl(value) !== null, {
    message: 'Video URL must be a canonical Aparat or YouTube watch URL.',
  });

export const installSchema = z
  .object({
    manager: z.string().min(1),
    command: z.string().min(1),
    primary: z.boolean().default(false),
    os: z.array(z.enum(installOsValues)).min(1),
    tab: z.string().min(1).optional(),
    label: z.string().min(1).optional(),
    script_url: httpUrlSchema.optional(),
    guide_label: z.string().min(1).optional(),
    guide_url: httpUrlSchema.optional(),
  })
  .superRefine((install, ctx) => {
    if (install.manager === 'script' && !install.script_url) {
      ctx.addIssue({
        code: 'custom',
        path: ['script_url'],
        message: 'script_url is required for script installs so the UI can link to it.',
      });
    }

    if (Boolean(install.guide_label) !== Boolean(install.guide_url)) {
      ctx.addIssue({
        code: 'custom',
        path: ['guide_url'],
        message: 'guide_label and guide_url must be provided together.',
      });
    }
  });

const tagSchema = z
  .string()
  .min(1)
  .transform((value) => normalizeTag(value))
  .refine((value) => TAG_PATTERN.test(value), {
    message: 'Tags must be lowercase English kebab-case (e.g. "developer-tools").',
  });

export const projectSchema = z
  .object({
    name: z.string().min(1),
    summary: z.string().min(1),
    repo: httpUrlSchema,
    license: z.string().min(1).default(''),
    platforms: z.array(z.enum(platformValues)).default([]),
    interfaces: z.array(z.enum(interfaceValues)).default([]),
    installs: z.array(installSchema).default([]),
    category: z.enum(categoryValues),
    tags: z.array(tagSchema).default([]),
    alternative_to: z.array(z.string().min(1)).default([]),
    links: z.array(projectLinkSchema).default([]),
    videos: z.array(videoUrlSchema).default([]),
    persian_support: z.enum(persianSupportValues).default('unknown'),
    works_in_iran: z.enum(worksInIranValues).default('unknown'),
    iran_link: z.enum(iranLinkValues).default('unknown'),
    needs_support: z.boolean().default(false),
    support_note: z.string().min(1).optional(),
    support_url: httpUrlSchema.optional(),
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

    const linkTypes = new Set<string>();
    for (const [index, link] of project.links.entries()) {
      if (linkTypes.has(link.type)) {
        ctx.addIssue({
          code: 'custom',
          path: ['links', index, 'type'],
          message: `Only one "${link.type}" link is allowed per project.`,
        });
      }
      linkTypes.add(link.type);
    }

    const videoKeys = new Set<string>();
    for (const [index, value] of project.videos.entries()) {
      const video = parseVideoUrl(value);
      if (!video) continue;
      const key = videoKey(video);
      if (videoKeys.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['videos', index],
          message: 'Each video may only be listed once.',
        });
      }
      videoKeys.add(key);
    }
  });

// ── Taxonomy ────────────────────────────────────────────────────────────────

const facetMatchSchema: z.ZodType<FacetMatch> = z.object({
  platforms: z.array(z.enum(platformValues)).optional(),
  interfaces: z.array(z.enum(interfaceValues)).optional(),
  package_managers: z.array(z.string().min(1)).optional(),
  category: z.array(z.enum(categoryValues)).optional(),
  tags: z.array(z.string().min(1)).optional(),
  alternative_to: z.array(z.string().min(1)).optional(),
  license: z.array(z.string().min(1)).optional(),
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
    source: z.enum(['tags', 'alternative_to', 'license']).optional(),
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

// ── Collections ─────────────────────────────────────────────────────────────

const collectionDefinitionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  icon: z.string().min(1),
  categories: z.array(z.enum(categoryValues)).default([]),
  tags: z.array(z.string().min(1)).default([]),
  projects: z.array(z.string().min(1)).default([]),
});

export const collectionsFileSchema = z
  .object({
    collections: z.array(collectionDefinitionSchema).default([]),
  })
  .superRefine((file, ctx) => {
    const ids = new Set<string>();
    for (const [index, collection] of file.collections.entries()) {
      if (ids.has(collection.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['collections', index, 'id'],
          message: `Duplicate collection id "${collection.id}".`,
        });
      }
      ids.add(collection.id);
    }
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
  language: z.string().min(1).nullable(),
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
