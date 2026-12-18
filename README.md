# Kunnandi

Source for the Kunnandi site, [kunnandi.dev](https://kunnandi.dev), a static site built with Astro.
Needs Node 22.23.4 or later.

```sh
npm ci
npm run dev       # http://localhost:4321, and on every interface (server.host in astro.config.mjs)
npm run build     # static site in dist/
npm run preview   # serves dist/
npm run check     # checks dist/, after a build
npm test          # tests the checks themselves
```

- `src/data/projects.ts`: the home page's areas and projects. A project with `journal` set to a tag shows its newest
  journal entry with that tag. Every finding is listed under its project, with the issues it was filed as; one missing
  on either side fails the build.
- `src/content/posts/`: one Markdown file per post, of one of two kinds, set by `kind`: a `finding`, published at
  `/blog/<slug>/`, or a `journal` entry, at `/journal/<slug>/`. The front matter needs `title`, `description`, `slug`,
  `date`, `kind` and `tags`; anything missing or extra fails the build. A `slug` never changes once published, because
  filed issues link to findings. The text before `<!-- more -->` is the excerpt on the post's list.
- A finding also needs `obs`, its observation number: the next free one, in publication order. `obs: 1` is shown as
  OBS-01. Once published, a number never changes and is never reused.
- `/blog/rss.xml` is the feed of the findings, `/journal/rss.xml` the journal's.
- `redirects` in `astro.config.mjs` sends the one journal entry first published under `/blog/` to `/journal/`.
- `legacy-urls.txt`: the addresses published before the site gets its own domain. Each must keep working. Frozen.
- `brand/`: the logo files, and `tokens.css`, the colours of both themes. Sites on kunnandi.dev subdomains keep a dated
  copy of `tokens.css`: change the colours here, then refresh the copies.

Every push and pull request runs `.github/workflows/pages.yml`: it builds the site, runs `npm test` and `npm run check`,
and checks the internal links and section anchors offline with [lychee](https://github.com/lycheeverse/lychee). Pushes to
`main` also deploy to GitHub Pages.

`npm run check` fails if an address in `legacy-urls.txt` is missing, if a page loads anything from another host, if a
text color has less than 4.5:1 contrast, or if the home page is over 200 KB, fonts included.
