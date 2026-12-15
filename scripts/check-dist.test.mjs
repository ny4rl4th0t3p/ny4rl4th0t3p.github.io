// Tests that check-dist.mjs catches what it is for. Run with npm test; no build needed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addresses,
  contrast,
  contrastProblems,
  coversAny,
  externalInCss,
  externalInHtml,
  fileFor,
} from './check-dist.mjs';

test('old addresses: comments and blank lines are skipped, folders map to index.html', () => {
  assert.deepEqual(addresses('# a comment\n\n/\n/blog/\n/blog/rss.xml\n'), ['/', '/blog/', '/blog/rss.xml']);
  assert.equal(fileFor('/'), 'index.html');
  assert.equal(fileFor('/blog/'), 'blog/index.html');
  assert.equal(fileFor('/blog/rss.xml'), 'blog/rss.xml');
});

test('html: anything loaded from another host is reported', () => {
  const cases = [
    '<script src="https://cdn.example/a.js"></script>',
    '<script async src=//cdn.example/a.js></script>',
    '<img alt="a > b" src="https://cdn.example/a.png">',
    "<img src='/a.png' srcset='/a.png 1x, https://cdn.example/b.png 2x'>",
    '<link rel="stylesheet" href="https://fonts.example/css2">',
    '<link href="https://fonts.example" rel="preconnect">',
    '<iframe src="https://video.example/1"></iframe>',
    '<p style="background: url(https://cdn.example/a.png)">x</p>',
    '<style>@import "https://fonts.example/css2";</style>',
  ];
  for (const html of cases) assert.equal(externalInHtml(html).length, 1, html);
});

test('html: links, metadata, own files and code samples are not reported', () => {
  const html = `
    <link rel="canonical" href="https://site.example/">
    <link rel="stylesheet" href="/_astro/a.css">
    <meta property="og:image" content="https://site.example/card.png">
    <a href="https://github.com/">GitHub</a>
    <img src="/a.png">
    <!-- <script src="https://cdn.example/a.js"></script> -->
    <script>const s = '<img src="https://cdn.example/a.png">';</script>
    <code>&lt;script src="https://cdn.example/a.js"&gt;</code>`;
  assert.deepEqual(externalInHtml(html), []);
});

test('css: url() and @import from another host are reported, own files and data are not', () => {
  assert.equal(externalInCss('a{background:url(https://cdn.example/a.png)}').length, 1);
  assert.equal(externalInCss('a{background:url( "//cdn.example/a.png" )}').length, 1);
  assert.equal(externalInCss("@import 'https://fonts.example/css2';").length, 1);
  assert.deepEqual(externalInCss('a{src:url(/_astro/a.woff2)}b{src:url(data:font/woff2;base64,AA//BB)}'), []);
});

test('contrast: known values', () => {
  assert.equal(contrast('#000000', '#ffffff').toFixed(2), '21.00');
  assert.equal(contrast('#ffffff', '#000000').toFixed(2), '21.00');
  assert.equal(contrast('#777777', '#ffffff').toFixed(2), '4.48');
});

const css = ({ muted = '#333333', toggleInk = '#ffffff' } = {}) => `
:root {
  --paper: #ffffff;
  --sheet: #ffffff;
  --ink: #000000;
  --muted: ${muted};
  --accent: #000000;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    --paper: #000000;
    --sheet: #000000;
    --ink: #ffffff;
    --muted: #ffffff;
    --accent: #ffffff;
  }
}
:root[data-theme='dark'] {
  --paper: #000000;
  --sheet: #000000;
  --ink: ${toggleInk};
  --muted: #ffffff;
  --accent: #ffffff;
}`;

test('contrast: good colors pass, a weak one fails on both backgrounds', () => {
  assert.deepEqual(contrastProblems(css()), []);
  assert.equal(contrastProblems(css({ muted: '#777777' })).length, 2);
});

test('contrast: the two copies of the dark colors must match', () => {
  const problems = contrastProblems(css({ toggleInk: '#eeeeee' }));
  assert.equal(problems.length, 1);
  assert.match(problems[0], /--ink differs/);
});

test('fonts: a unicode-range is matched, wildcards included', () => {
  const latin = 'U+??,U+131,U+2000-206F';
  assert.equal(coversAny(latin, [0x41]), true);
  assert.equal(coversAny(latin, [0x2019]), true);
  assert.equal(coversAny(latin, [0x416]), false);
  assert.equal(coversAny('U+4??', [0x416]), true);
});
