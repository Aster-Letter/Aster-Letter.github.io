import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { statuses, visibility } from './lib/content/policy';
import { slugPattern, routePattern } from './lib/content/routes';

const optionalText = z.string().nullish();

const common = {
  title: z.string().min(1),
  display_title: optionalText,
  subtitle: optionalText,
  date: z.coerce.date(),
  updated: z.coerce.date(),
  description: z.string().min(1),
  tags: z.array(z.string()).default([]),
  status: z.enum(statuses),
  visibility: z.enum(visibility),
  lang: z.string().default('zh-CN'),
  preview: z.object({
    label: z.string().min(1).optional(),
    quote: z.string().min(1).optional(),
    summary: z.string().min(1).optional(),
  }).optional(),
  featured: z.boolean().default(false),
  icon: optionalText,
  cover: optionalText,
  cover_alt: optionalText,
  cover_source: z.url().optional(),
  slug: z.string().regex(slugPattern),
  route: z.string().regex(routePattern).optional(),
  source_format: optionalText,
  html_output: optionalText,
  pdf_output: optionalText,
  typst_source: optionalText,
  outputs: z.array(z.object({ label: z.string(), url: z.string() })).optional(),
};

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({ ...common, type: z.literal('post'), cover_type: optionalText }),
});

const writing = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/writing' }),
  schema: z.object({
    ...common,
    type: z.literal('writing'),
    category: z.enum(['fiction', 'poetry', 'essay', 'worldbuilding', 'translation']),
    series: optionalText,
    maturity: z.enum(['polished', 'developing', 'seed']),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    ...common,
    type: z.literal('project'),
    category: z.enum(['code', 'coursework', 'event', 'creative', 'music', 'visual', 'research']),
    role: z.string().min(1),
    start: z.coerce.date().optional(),
    end: z.coerce.date().nullish(),
    links: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    media_heavy: z.boolean().default(false),
    media_note: optionalText,
    theme: z.enum(['default', 'cg-rgba']).default('default'),
    comparison: z.object({
      label: z.string().min(1),
      values: z.array(z.object({ label: z.string().min(1), percent: z.number().positive().max(100) })).min(1),
    }).optional(),
    presentation: z.object({
      url: z.string().regex(routePattern),
      title: z.string(),
      aspect_ratio: z.string().regex(/^[1-9]\d*:[1-9]\d*$/),
    }).optional(),
  }),
});

const logs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/logs' }),
  schema: z.object({ ...common, type: z.literal('log') }),
});

export const collections = { posts, writing, projects, logs };
