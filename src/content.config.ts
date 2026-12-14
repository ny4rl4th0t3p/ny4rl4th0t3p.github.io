import {defineCollection} from 'astro:content';
import {glob} from 'astro/loaders';
import {z} from 'astro/zod';

// The fields every post has.
const shared = {
    title: z.string(),
    // One plain sentence, for search results, link previews and the feed.
    description: z.string(),
    // The URL is /blog/<slug>/. Filed issues link to these, so a slug never changes once published.
    slug: z.string().regex(/^[a-z0-9_-]+$/),
    date: z.coerce.date(),
    tags: z.array(z.string()).min(1),
};

// The posts. A post with a missing, misspelled or extra front matter field fails the build.
const posts = defineCollection({
    loader: glob({base: './src/content/posts', pattern: '**/*.md'}),
    schema: z.discriminatedUnion('kind', [
        // A finding (filed upstream, or published with a full reproduction), at /blog/<slug>/. obs is its observation
        // number, given in publication order: 1 is shown as OBS-01. Once published, it never changes and is never reused.
        z.strictObject({...shared, kind: z.literal('finding'), obs: z.number().int().positive()}),
        // A journal entry, on how a project evolves, at /journal/<slug>/.
        z.strictObject({...shared, kind: z.literal('journal')}),
    ]),
});

export const collections = {posts};