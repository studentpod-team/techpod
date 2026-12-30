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
    tags: z.array(z.string()).default([]), // what we built: short capability labels
    ai: z.boolean().default(false), // shows an "AI-powered" label
    // Case study page (pages/work/[id].astro). Only state what is true and checkable.
    goal: z.string(),
    built: z.array(z.string()),
    result: z.string(),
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
    bestFor: z.string().optional(), // one-line "who is this for"
    badge: z.string().optional(), // label on the recommended model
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
    points: z.array(z.string()).default([]), // short capability bullets under the description
    // Which illustration to show; mapped to a component in features/services/Services.astro
    visual: z.enum(['browser', 'phone', 'canvas', 'graph', 'blocks', 'cloud', 'shield']),
    width: z.string().regex(/^\d+%$/), // visual width inside the sticky stage, e.g. "82%"
    order: z.number(),
    // Service page (pages/services/[id].astro)
    seoTitle: z.string(),
    seoDescription: z.string(),
    sections: z.array(z.object({ heading: z.string(), text: z.string() })),
    related: z.array(z.string()).default([]), // project ids
  }),
});

export const collections = { projects, pricing, services };
