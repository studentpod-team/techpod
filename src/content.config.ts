import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    category: z.string(),
    description: z.string(),
    image: image(), // screenshot in src/assets/projects
    device: z.enum(['desktop', 'phone']),
    url: z.url(),
    order: z.number(),
  }),
});

const pricing = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/pricing' }),
  schema: z.object({
    name: z.string(),
    price: z.string(),
    note: z.string(),
    summary: z.string(),
    features: z.array(z.string()),
    cta: z.string(),
    featured: z.boolean().default(false),
    order: z.number(),
  }),
});

const services = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/services' }),
  schema: z.object({
    name: z.string(),
    text: z.string(),
    // Which illustration to show; mapped to a component in features/services/Services.astro
    visual: z.enum(['browser', 'phone', 'canvas', 'graph', 'blocks']),
    width: z.string().regex(/^\d+%$/), // visual width inside the sticky stage, e.g. "82%"
    order: z.number(),
  }),
});

export const collections = { projects, pricing, services };
