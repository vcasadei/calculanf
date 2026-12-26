/**
 * Content collections: the guides and the glossary entries, written in Markdown.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { esquemaGuia } from './guias/esquema.ts';

const texto = z.object({ title: z.string(), description: z.string(), date: z.string().optional() });

export const collections = {
  guides: defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/guides' }), schema: esquemaGuia }),
  glossary: defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/glossary' }), schema: texto }),
};
